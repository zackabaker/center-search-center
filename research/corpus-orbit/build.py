"""Compile the dated corpus, verified map and literal concordance into one offline visualization."""
import argparse
import base64
from collections import Counter, defaultdict
from datetime import datetime
from hashlib import sha256
import gzip
import json
import math
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
WORD = re.compile(r"\w+|[^\w\s]", re.UNICODE)
SKIP = re.compile(r"Thanks for reading Center Study Center|Thanks for reading GA Newsletter|reader-supported publication|^Subscribe$|^Share$")
FOLD = str.maketrans({"’": "'", "‘": "'", "‑": "-", "‐": "-"})


def token(text):
    return text.casefold().translate(FOLD)


def month(date):
    if not date:
        return -1
    for fmt in ("%b %d, %Y", "%b %Y", "%B %d, %Y", "%B %Y", "%Y"):
        try:
            parsed = datetime.strptime(date, fmt)
            return parsed.year * 12 + parsed.month - 1
        except ValueError:
            continue
    if re.fullmatch(r"[A-Za-z]+ \d{4}", date):
        return int(date[-4:])*12
    raise ValueError(f"Unrecognized date {date}")


def literal_index(concepts):
    trie = {}
    for idx,c in enumerate(concepts):
        for alias in [c["name"],*c.get("spellings",[])]:
            words = [token(m[0]) for m in WORD.finditer(alias)]
            if not words:
                continue
            part = trie
            for word in words:
                part = part.setdefault(word,{})
            part.setdefault(None,set()).add(idx)
    return trie


def occurrences(text,trie):
    tokens = [(token(m[0]),m.start(),m.end()) for m in WORD.finditer(text)]
    for i,(word,start,_) in enumerate(tokens):
        branch = trie.get(word)
        j=i
        while branch is not None:
            for concept in branch.get(None,()):
                yield concept,start,tokens[j][2]
            j+=1
            branch=branch.get(tokens[j][0]) if j<len(tokens) else None


def compile_data(desk,cache,delta,positions,anchors):
    source = re.search(r'<script id="payload"[^>]*>(.*?)</script>',desk.read_text(),re.S)
    edition=json.loads(gzip.decompress(base64.b64decode(source[1])))
    raw=json.loads(cache.read_text())
    bodies={r["slug"]:r["content"] for r in (raw if isinstance(raw,list) else raw["posts"])}
    patch=json.loads(delta.read_text())
    bodies.update((r["slug"],r["content"]) for r in patch["added"]+patch["changed"])
    catalog=edition["concepts"]
    trie=literal_index(catalog)
    concepts=[dict(id=c["id"],name=c["name"],kind=c["kind"],aliases=c.get("spellings",[]),literal=[],mapped=[],edges=[],first=None,definition=None) for c in catalog]
    ids={c["id"]:i for i,c in enumerate(catalog)}
    docs=[]; indices={}
    for slug,meta in sorted(edition["texts"].items()):
        body=bodies[slug]
        if sha256(body.encode()).hexdigest()!=meta["bodyHash"]:
            raise ValueError(f"Source version mismatch for {slug}")
        paras=[p for p in re.split(r"\n\n+",body) if p.strip() and not SKIP.search(p)]
        idx=len(docs);indices[slug]=idx
        docs.append(dict(slug=slug,title=meta["title"],date=meta["date"],month=month(meta["date"]),source=meta["source"],author=meta["author"],katz=meta.get("matrixEligible",False),p=paras))
        for pi,paragraph in enumerate(paras):
            for ci,start,end in occurrences(paragraph,trie):
                concepts[ci]["literal"].append([idx,pi,start,end])
    spans=[]; spanid={}
    def span(sid):
        if sid in spanid:
            return spanid[sid]
        e=edition["evidence"][sid]
        di=indices[e["slug"]]; pi=e["paragraph"]-1
        p=docs[di]["p"][pi]; i=e["start"]; j=e["end"]
        if " ".join(p[i:j].split())!=" ".join(e["quote"].split()):
            raise ValueError(f"Evidence changed at {sid}")
        spanid[sid]=len(spans);spans.append([di,pi,i,j])
        return spanid[sid]
    for i,c in enumerate(catalog):
        for row in c.get("roles",[]):
            review=row.get("review") or {}
            if review.get("verdict")!="rejected":
                concepts[i]["mapped"].append([span(row["sid"]),row["role"],review.get("verdict","")])
        for field,key in [("firstUse","first"),("definition","definition")]:
            if c.get(field):
                n=span(c[field]);concepts[i][key]=n
                concepts[i]["mapped"].append([n,"recorded first use" if key=="first" else "recorded definition",""])
        for e in edition["origins"].get(c["id"],{}).get("evidence",[]):
            if (e.get("review") or {}).get("status")=="same-sense":
                concepts[i]["mapped"].append([span(e["sid"]),"earlier same-sense use","agent reviewed"])
    edges=[]
    for r in edition["links"]:
        review=r.get("review") or {}
        if review.get("verdict")=="rejected":
            continue
        a,b=ids[r["a"]],ids[r["b"]]
        n=len(edges);edges.append([a,b,span(r["sid"]),r["kind"],r["how"],review.get("verdict","")])
        concepts[a]["edges"].append(n)
        if a!=b:
            concepts[b]["edges"].append(n)
    cross=[]
    for slug,rows in edition["cross"].items():
        for r in rows:
            cross.append([indices[slug],indices.get(r["to"],-1),r["to"],r["kind"],span(r["sid"])])
    locations=json.loads(positions.read_text())["texts"]
    for doc in docs:
        doc["mapXY"] = locations.get(doc["slug"])
    for c in concepts:
        focus={spans[m[0]][0] for m in c["mapped"]}
        focus.update(spans[edges[e][2]][0] for e in c["edges"])
        if not focus:
            focus.update(h[0] for h in c["literal"])
        xy=[locations[docs[i]["slug"]] for i in sorted(focus) if docs[i]["slug"] in locations]
        seed=int(sha256(c["id"].encode()).hexdigest()[:12],16)/16**12
        angle=math.atan2(sum(y for _,y in xy),sum(x for x,_ in xy)) if xy else math.tau*seed
        c["angle"]=anchors.get(c["id"],round(angle,5));c["seed"]=round(seed,7)
    return dict(docs=docs,concepts=concepts,spans=spans,edges=edges,cross=cross)


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--repo",type=Path,default=Path.cwd())
    cli.add_argument("--desk",type=Path)
    cli.add_argument("--delta",type=Path)
    cli.add_argument("--layout",type=Path,default=HERE/"layout.json")
    cli.add_argument("--save-layout",action="store_true",help="Preserve the coordinates of newly introduced entries")
    cli.add_argument("--output",type=Path,required=True)
    args=cli.parse_args()
    root=args.repo/"research/scholar-workbench"
    data=compile_data(args.desk or root/"release/workbench.html",args.repo/"src/data/posts-cache.json",args.delta or root/"data/edition-delta.json",args.repo/"src/data/map/positions.json",json.loads(args.layout.read_text()) if args.layout.exists() else {})
    if args.save_layout:
        args.layout.write_text(json.dumps({c["id"]:c["angle"] for c in data["concepts"]},sort_keys=True,indent=1,ensure_ascii=False)+"\n")
    packed=gzip.compress(json.dumps(data,ensure_ascii=False,separators=(",",":")).encode(),compresslevel=7,mtime=0)
    notices = [(HERE/"fonts"/filename).read_text() for filename in ("archivo-OFL.txt","source-serif-OFL.txt")]
    fonts = ["/*"+"\n".join(notices)+"*/"]
    for filename, family, style in [
        ("archivo-regular", "Archivo", "normal"),
        ("source-serif-regular", "Source Serif 4", "normal"),
        ("source-serif-italic", "Source Serif 4", "italic"),
    ]:
        encoded = base64.b64encode((HERE / "fonts" / (filename + ".woff2")).read_bytes()).decode()
        fonts.append(f'@font-face{{font-family:"{family}";font-style:{style};font-weight:200 900;font-display:swap;src:url(data:font/woff2;base64,{encoded}) format("woff2")}}')
    html=(HERE/"orbit.html").read_text().replace("__CORPUS_PAYLOAD__",base64.b64encode(packed).decode()).replace("__ORBIT_SCRIPT__",(HERE/"orbit.js").read_text())
    html=html.replace("__ORBIT_FONTS__", "\n".join(fonts)).replace("__ORBIT_STYLE__", (HERE/"orbit.css").read_text())
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(html)
    print(json.dumps(dict(texts=len(data["docs"]),undated=sum(t["month"]<0 for t in data["docs"]),entries=len(data["concepts"]),literalOccurrences=sum(len(c["literal"]) for c in data["concepts"]),relationships=len(data["edges"]),textLinks=len(data["cross"]),bytes=args.output.stat().st_size)))
