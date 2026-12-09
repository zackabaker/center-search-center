"""Refresh the anatomy panel's embedded snapshot from a Center Study checkout."""
import argparse
import hashlib
import json
from pathlib import Path
import re

WORKS = [
    "declarative-imaginary", "perfecting-the-imperative-and-imperative-exchange-originary-fintech",
    "sovereign-commands-anarchistic-demands-gablog", "moral-thresholds", "the-right-of-the-idiom-yet-again",
    "idiomatic-intelligence-as-register", "fit-to-measure", "idiom-and-the-differend",
    "money-and-capital-as-media-and-power", "scenic-design-practices", "media-technology-and-originary-grammar",
    "tokenization",
]
TERMS = [
    ("imperative-exchange","Imperative exchange",["imperative exchange","imperative exchanges"]),
    ("idiom","Idiom",["idiom","idioms"]),("differend","Differend",["differend","differends"]),
    ("measurement","Measurement",["measurement","measurements"]),
    ("debt-and-credit","Debt and credit",["debt","debts","credit"]),
    ("deferral","Deferral",["deferral","deferrals"]),("money","Money",["money"]),
    ("media","Media",["media","medium"]),("technology","Technology",["technology","technologies"]),
    ("succession","Succession",["succession"]),("declarative","Declarative",["declarative","declaratives"]),
]
ROLES=["defines","works out","applies","coins","revises","sets aside"]
STRIP=re.compile(r"Thanks for reading Center Study Center|Thanks for reading GA Newsletter|reader-supported publication|^Subscribe$|^Share$")
def rows(path):
    return [json.loads(s) for s in path.read_text().splitlines() if s]
def build(repo):
    root=repo/"src/data"
    posts={p["slug"]:p for p in json.loads((root/"posts-cache.json").read_text())}
    texts={p["slug"]:p for p in rows(root/"map/texts.jsonl")}
    concepts={p["id"]:p["name"] for p in rows(root/"map/concepts.jsonl")}
    mentions=rows(root/"map/mentions.jsonl")
    documents=[]
    for slug in WORKS:
        p=posts[slug]; body=p["content"]
        digest=hashlib.sha256(body.encode()).hexdigest()
        assert digest.startswith(texts[slug]["contentHash"]), f"Changed source: {slug}"
        paragraphs=[{"text":s,"coded":[],"words":{}} for s in re.split(r"\n\n+",body) if s.strip() and not STRIP.search(s)]
        for phrase,label,aliases in TERMS:
            choices=[r"[\s‐‑-]+".join(re.escape(w) for w in a.split()) for a in aliases]
            expr=re.compile(r"(?<!\w)(?:"+"|".join(choices)+r")(?!\w)",re.I)
            for v in paragraphs:
                count=len(expr.findall(v["text"]))
                if count:v["words"][phrase]=count
        unresolved=0
        for row in (x for x in mentions if x["slug"]==slug):
            needle=r"\s+".join(re.escape(w) for w in row["sentence"].split())
            matches=[(v,m) for v in paragraphs for m in re.finditer(needle,v["text"])]
            if len(matches)!=1:
                unresolved+=1;continue
            v,m=matches[0]
            v["coded"].append({"id":row["conceptId"],"concept":concepts[row["conceptId"]],"role":row["role"],"quote":m.group()})
        documents.append({"slug":slug,"title":p["title"],"date":p["date"],"venue":"GABlog" if p["source"]=="gablog" else "Bouvard Substack","hash":digest,"paragraphs":paragraphs,"unresolved":unresolved})
    return {"documents":documents,"terms":[{"id":i,"label":l,"aliases":a} for i,l,a in TERMS],"roles":ROLES,"mapDate":rows(root/"map/runs.jsonl")[-1]["date"]}
if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--repo",required=True,type=Path)
    cli.add_argument("--panel",type=Path,default=Path(__file__).with_name("anatomy.html"))
    args=cli.parse_args();html=args.panel.read_text()
    data=json.dumps(build(args.repo),ensure_ascii=False,separators=(",",":")).replace("<","\\u003c")
    patt=r'(<script id="edition" type="application/json">).*?(</script>)'
    result,n=re.subn(patt,lambda m:m[1]+data+m[2],html,flags=re.S)
    if n!=1:raise ValueError("Unable to identify one dataset")
    args.panel.write_text(result)
