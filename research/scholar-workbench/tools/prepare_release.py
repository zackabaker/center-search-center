"""Resolve a frozen scholarly edition against generated local and public reader bodies.

No source export is committed. New texts beyond the editorial overlay are
reported in the build manifest and stay outside this release until reviewed.
"""
import argparse
import hashlib
import json
from pathlib import Path


def read_json(path):
    return json.loads(path.read_bytes())


def records(obj):
    if isinstance(obj,list): return obj
    if not isinstance(obj.get("posts"),list) or len(obj["posts"])!=obj.get("count",len(obj["posts"])):
        raise ValueError("Invalid public archive download")
    return obj["posts"]


def fingerprint(post):
    return hashlib.sha256(post["content"].encode()).hexdigest()


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo",type=Path,default=Path.cwd())
    parser.add_argument("--live",type=Path,required=True)
    parser.add_argument("--temp",type=Path,required=True)
    parser.add_argument("--manifest",type=Path,required=True)
    args=parser.parse_args()
    root=args.repo
    work=root/"research/scholar-workbench"
    base=[json.loads(s) for s in (root/"src/data/map/texts.jsonl").read_text().splitlines()]
    extension=read_json(work/"coverage/overlay.json")["texts"]
    base_by_slug={p["slug"]:p for p in base}
    overlay_by_slug={p["slug"]:p for p in extension}
    if set(base_by_slug)&set(overlay_by_slug): raise ValueError("Overlap between map and editorial extension")
    cache={p["slug"]:p for p in records(read_json(root/"src/data/posts-cache.json"))}
    public=read_json(args.live)
    live={p["slug"]:p for p in records(public)}
    if any(p["source"]!="substack" for p in live.values()):
        raise ValueError("Use the public Substack-only export")
    repaired=[]
    for slug,t in base_by_slug.items():
        local=cache.get(slug)
        if local and fingerprint(local).startswith(t["contentHash"]): continue
        replacement=live.get(slug)
        if not replacement or not fingerprint(replacement).startswith(t["contentHash"]):
            raise ValueError("Missing hash-matched base document: "+slug)
        cache[slug]=replacement
        repaired.append(slug)
    extras=[]
    for slug,t in overlay_by_slug.items():
        source=live.get(slug)
        if not source or fingerprint(source)!=t["sha256"]:
            raise ValueError("Live reader differs from annotated edition: "+slug)
        extras.append({**source,"sha256":t["sha256"]})
    args.temp.mkdir(parents=True,exist_ok=True)
    cache_path=root/"src/data/posts-cache.json"
    cache_path.write_text(json.dumps(list(cache.values()),ensure_ascii=False))
    (args.temp/"overlay-posts.json").write_text(json.dumps(extras,ensure_ascii=False))
    # The delta format also supports reproducing the editorial quote checks.
    (args.temp/"edition-delta.json").write_text(json.dumps({"added":extras},ensure_ascii=False))
    args.manifest.parent.mkdir(parents=True,exist_ok=True)
    out={"baseTexts":len(base),"baseSubstackTexts":sum(p["source"]=="substack" for p in base),
         "extensionTexts":len(extras),"publicSubstackTextsAtBuild":len(live),
         "sourceDownload":"https://center.study/api/download?sources=substack&format=json",
         "downloadExported":public.get("exported"),"baseBodiesRecoveredFromPublicExport":sorted(repaired),
         "publishedSubstackOutsideEdition":sorted(set(live)-set(base_by_slug)-set(overlay_by_slug)),
         "baseLedgerSha256":hashlib.sha256((root/"src/data/map/texts.jsonl").read_bytes()).hexdigest(),
         "overlaySha256":hashlib.sha256((work/"coverage/overlay.json").read_bytes()).hexdigest()}
    args.manifest.write_text(json.dumps(out,indent=2)+"\n")
    print(json.dumps(out))

if __name__=="__main__":main()
