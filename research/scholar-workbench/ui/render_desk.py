"""Build a self-contained Center Study reading desk from checked archive-map tables."""
import argparse
import base64
import datetime
import gzip
import hashlib
import html
import json
import re
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import quote


def jsonfile(path, default):
    return json.loads(path.read_text()) if path else default


def jsonl(path):
    return [json.loads(line) for line in path.read_text().splitlines() if line.strip()]


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def flat(text):
    return " ".join(text.split())


def reader_paragraphs(body):
    # Keep the numbering contract in src/lib/post-paragraphs.ts.
    stripped = re.compile(r"Thanks for reading Center Study Center|Thanks for reading GA Newsletter|reader-supported publication|^Subscribe$|^Share$")
    rows = []
    for m in re.finditer(r"(^|\n\n+)([\s\S]*?)(?=\n\n+|\Z)", body):
        value = m[2]
        if value.strip() and not stripped.search(value):
            rows.append((m.start(2), value, flat(value)))
    return rows


def build(args):
    base = args.repo / "src/data"
    maps = base / "map"
    concepts = jsonl(maps / "concepts.jsonl")
    texts = jsonl(maps / "texts.jsonl")
    mentions = jsonl(maps / "mentions.jsonl")
    edges = jsonl(maps / "concept-links.jsonl")
    references = jsonl(maps / "references.jsonl")
    text_links = jsonl(maps / "text-links.jsonl")
    meta = {t["slug"]: dict(t) for t in texts}
    raw = jsonfile(args.posts or base / "posts-cache.json", [])
    documents = {p["slug"]: p for p in (raw if isinstance(raw, list) else raw["posts"])}
    supplement = jsonfile(args.overlay, {})
    if args.overlay_posts:
        raw_extra = jsonfile(args.overlay_posts, [])
        documents.update({p["slug"]: p for p in (raw_extra if isinstance(raw_extra, list) else raw_extra.get("posts",raw_extra.get("added",[])))})
    known={c["id"] for c in concepts}
    for c in supplement.get("concepts",[]):
        if c["id"] not in known:concepts.append(dict(c,supplement=True));known.add(c["id"])
    text_links += supplement.get("textLinks",[])
    for t in supplement.get("texts", []):
        if t["slug"] in meta and meta[t["slug"]].get("contentHash") != t.get("contentHash"):
            raise ValueError("Conflicting text versions: "+t["slug"])
        meta[t["slug"]] = dict(t, supplement=True)
    mentions += [dict(row, supplement=True) for row in supplement.get("mentions", [])]
    edges += [dict(row, supplement=True) for row in supplement.get("conceptLinks", [])]
    skeptic = jsonl(args.reviews) if args.reviews else []
    reviewed = {r["recordHash"]: r for r in skeptic if r.get("recordHash")}
    review_by_ref = {tuple(r["ref"]):r for r in skeptic}
    references_by_key = Counter([tuple(("p",r["a"],r["b"],r["slug"],r["kind"])) for r in edges] +
                                [tuple(("m",r["conceptId"],r["slug"],r["role"])) for r in mentions])
    paragraphs = {}
    source_paras = {}
    handles = defaultdict(set)
    raw_ga = (base / "ga_context.txt").read_text().split("<generative_anthropology_blog>",1)[1].split("</generative_anthropology_blog>",1)[0]
    for entry in re.split(r"(?m)^Title: ",raw_ga)[1:]:
        byline = re.search(r"(?m)^Author: (.+)$",entry.partition("Article: ")[0])
        handles[html.unescape(entry.splitlines()[0].strip())].add(byline[1].strip() if byline else "unknown")
    for slug,t in meta.items():
        doc = documents.get(slug,{})
        author = doc.get("author")
        if not author and t["source"]=="gablog":
            byline=handles.get(t["title"],set())
            if byline=={"adam"}:author="Adam Katz"
            elif byline=={"ericgans"}:author="Eric Gans"
            elif len(byline)==1:author="GABlog byline · "+next(iter(byline))
        if not author and t["source"]=="substack":author="Dennis Bouvard Substack"
        t["author"]=author or "Per-post attribution unavailable"
        byline=handles.get(t["title"],set())
        t["matrixEligible"]=(t["source"]=="gablog" and byline=={"adam"} and (not doc.get("author") or doc["author"]=="Adam Katz")) or (t["source"]=="substack" and (not doc.get("author") or doc["author"] in {"Adam Katz","Dennis Bouvard"}))
        body = doc.get("content","")
        t["literalResentment"]=bool(t["matrixEligible"] and re.search(r"(?<!\w)resentment(?!\w)",body,re.I))
        sha = digest(body) if body else ""
        edition = t.get("contentHash","")
        t["bodyHash"]=sha
        t["verifiedBody"]=bool(sha and (not edition or sha.startswith(edition)))
        if t["verifiedBody"]:
            source_paras[slug]=reader_paragraphs(body)
    evidence = {}
    def pin(slug, sentence, bounds=None, body_hash=None):
        if not sentence or not slug:return None
        pid="s-"+digest(slug+"\0"+sentence)[:20]
        if body_hash and (not meta.get(slug,{}).get("bodyHash","").startswith(body_hash)):
            bounds=None
        if bounds:
            start,end=bounds
            if documents.get(slug,{}).get("content","")[start:end]==sentence:
                for i,(offset,body,_) in enumerate(source_paras.get(slug,[]),1):
                    if offset<=start and end<=offset+len(body):
                        if pid in evidence and evidence[pid].get("bodyStart",start)!=start:
                            pid+="-"+str(start)
                        paragraphs[slug+"#p-"+str(i)]=body
                        evidence[pid]={"id":pid,"slug":slug,"quote":sentence,"paragraph":i,"start":start-offset,"end":end-offset,"bodyStart":start,"bodyEnd":end}
                        return pid
        if pid in evidence:return pid
        target=flat(sentence)
        hits=[]
        for i,(offset,body,normalized) in enumerate(source_paras.get(slug,[]),1):
            if not target or target not in normalized:continue
            if target in body:
                start=body.index(target); end=start+len(target)
                if body.find(target,start+1)!=-1:
                    hits.extend([None,None]);continue
            else:
                matches=list(re.finditer(r"\s+".join(re.escape(w) for w in target.split()),body))
                if len(matches)!=1:
                    hits.extend([None]*len(matches));continue
                start,end=matches[0].span()
            hits.append((i,offset,body,start,end))
        row={"id":pid,"slug":slug,"quote":sentence}
        if len(hits)==1:
            i,offset,body,start,end=hits[0]
            para_id=slug+"#p-"+str(i)
            paragraphs[para_id]=body
            row.update({"paragraph":i,"start":start,"end":end,"bodyStart":offset+start,"bodyEnd":offset+end,
                        "quote":body[start:end]})
        evidence[pid]=row
        return pid
    def record(row,ref):
        original={k:v for k,v in row.items() if k!="supplement"}
        sha=digest(json.dumps(original, ensure_ascii=False, sort_keys=True, separators=(",",":")))
        verdict=reviewed.get(sha)
        if not verdict and references_by_key[tuple(ref)]==1:
            candidate=review_by_ref.get(tuple(ref))
            if candidate and (not candidate.get("recordHash") or candidate.get("evidence",{}).get("text")==row["sentence"]):
                verdict=candidate
        return {"sid":pin(row["slug"],row["sentence"]),"ref":ref,"hash":sha[:16],"review":verdict,"supplement":bool(row.get("supplement"))}
    roles=defaultdict(list); links=[]
    for m in mentions:
        roles[m["conceptId"]].append(dict(record(m,["m",m["conceptId"],m["slug"],m["role"]]),role=m["role"]))
    for r in references:
        roles[r["refId"]].append({"sid":pin(r["slug"],r["sentence"]),"role":r["stance"],"ref":["r",r["refId"],r["slug"],r["stance"]]})
    for e in edges:
        links.append(dict(record(e,["p",e["a"],e["b"],e["slug"],e["kind"]]),a=e["a"],b=e["b"],kind=e["kind"],how=e.get("how",""),qualification=e.get("qualification","")))
    for c in concepts:
        for k in ("firstUse","definition"):
            if c.get(k):
                c[k]=pin(c[k]["slug"],c[k]["sentence"])
        c["roles"]=roles[c["id"]]
    cross=defaultdict(list)
    for t in text_links:
        cross[t["from"]].append({"to":t["to"],"kind":t["kind"],"how":t["how"],"sid":pin(t["from"],t["sentence"])})
    discovery=jsonfile(args.hypotheses,{})
    hypotheses=discovery.get("hypotheses",[])
    candidates=discovery.get("candidates",[])
    for h in hypotheses+candidates:
        for w in h.get("witnesses",[]):
            if w.get("quote") and w.get("slug"):w["sid"]=pin(w["slug"],w["quote"])
    origins=jsonfile(args.origins,{}).get("records",[])
    orig={}
    for o in origins:
        if not o.get("earlierEvidence") and not o.get("baseline57"):continue
        slim={k:o.get(k) for k in ("status","review","baseline57")}
        slim["evidence"]=[]
        review=o.get("review") or {}
        judgments={(j.get("slug"),j.get("paragraph")):j for j in ([review]+list(review.get("additionalWitnesses",[]))) if j}
        for w in o.get("earlierEvidence",[]):
            x={"slug":w["slug"],"date":w.get("date"),"author":w.get("authorScope"),"spelling":w.get("matchedText") or w.get("spelling"),"review":judgments.get((w["slug"],w.get("paragraph")))}
            if w["slug"] not in meta and w["slug"] in documents:
                doc=documents[w["slug"]]; meta[w["slug"]]={"slug":w["slug"],"title":doc["title"],"date":doc.get("date"),"source":doc["source"],"author":w.get("authorScope") or doc.get("author") or "Earlier evidence","bodyHash":digest(doc["content"]),"contextOnly":True}
                if w.get("bodyHash") and not meta[w["slug"]]["bodyHash"].startswith(w["bodyHash"]):continue
                source_paras[w["slug"]]=reader_paragraphs(doc["content"])
            if w.get("excerpt"):x["sid"]=pin(w["slug"],w["excerpt"],w.get("excerptSpan"),w.get("bodyHash"))
            slim["evidence"].append(x)
        orig[o["conceptId"]]=slim
    casefile=jsonfile(args.casefile,{})
    for w in casefile.get("passages",[]):
        w["sid"]=pin(w["slug"],w.get("quote") or w.get("text",""))
    echoes=jsonfile(args.echoes,{}).get("pairs",[])
    for e in echoes:
        for side in ("left","right"):
            w=e[side];w["sid"]=pin(w["slug"],w["exact"])
    editorial=jsonfile(args.candidates,{}).get("candidates",[])
    challenges=jsonfile(args.challenges,{}).get("challenges",[])
    for proposal in editorial:
        for w in proposal.get("witnesses",[])+proposal.get("falsePositives",[]):
            w["sid"]=pin(w["slug"],w.get("quote",""))
    for challenge in challenges:
        for w in challenge.get("evidence",[]):
            w["sid"]=pin(w["slug"],w.get("quote",""))
    return {"schema":1,"editorial":editorial,"challenges":challenges,"casefile":casefile,"echoes":echoes,"texts":meta,"concepts":concepts,"links":links,"evidence":evidence,"paragraphs":paragraphs,
            "origins":orig,"candidates":candidates,"hypotheses":hypotheses,"cross":cross,"mappedCount":len(texts),"mapDate":jsonl(maps/"runs.jsonl")[-1].get("date"),"supplement":len(supplement.get("texts",[])),"reviews":len(skeptic),
            "coverage":{"roles":len(mentions),"references":len(references),"edges":len(edges),"verified":sum(bool(x.get("paragraph")) for x in evidence.values()),"evidence":len(evidence)}}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo",type=Path,default=Path.cwd())
    for k in ("posts","reviews","hypotheses","origins","overlay","overlay-posts","casefile","echoes","candidates","challenges"):
        parser.add_argument("--"+k,type=Path)
    parser.add_argument("--output",type=Path,required=True)
    args=parser.parse_args();data=build(args)
    packed=base64.b64encode(gzip.compress(compact(data).encode(),compresslevel=8,mtime=0)).decode("ascii")
    template=Path(__file__).with_name("desk.template.html").read_text()
    if template.count("__PACKED_DESK__")!=1:raise ValueError("Dataset placeholder missing")
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(template.replace("__PACKED_DESK__",packed))
    print(compact({"mappedConcepts":len(data["concepts"]),"mapTexts":data["mappedCount"],"supplement":data["supplement"],"reviewed":data["reviews"],"attachedReviews":sum(bool(r.get("review")) for c in data["concepts"] for r in c["roles"])+sum(bool(r.get("review")) for r in data["links"]),"origins":len(data["origins"]),"casefilePassages":len(data["casefile"].get("passages",[])),"matrixEligibleWorks":len({t["bodyHash"] or t["slug"] for t in data["texts"].values() if t.get("matrixEligible")}),"echoes":len(data["echoes"]),"editorialCandidates":len(data["editorial"]),"independentChallenges":len(data["challenges"]),"machineCandidates":len(data["candidates"]),"hypotheses":len(data["hypotheses"]),**data["coverage"],"bytes":args.output.stat().st_size}))


if __name__=="__main__":
    main()
