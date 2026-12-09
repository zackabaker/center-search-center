"""Inventory public Substack additions and changed texts against the Fable map."""
import argparse
import hashlib
import json
from pathlib import Path


def collect(export, inventory):
    posts = export["posts"]
    if export.get("count") != len(posts) or not posts:
        raise ValueError("Incomplete archive export")
    baseline = {row["slug"]: row for row in inventory if row["source"] == "substack"}
    by_slug = {p["slug"]: p for p in posts}
    if len(by_slug) != len(posts) or any(p["source"] != "substack" for p in posts):
        raise ValueError("Expected a unique Substack-only archive edition")
    added, changed = [], []
    for slug, post in sorted(by_slug.items()):
        if not post.get("content", "").strip() or not post.get("title"):
            raise ValueError(f"Missing text or title for {slug}")
        revision = hashlib.sha256(post["content"].encode()).hexdigest()
        if slug not in baseline or baseline[slug]["contentHash"] != revision[:16]:
            target = added if slug not in baseline else changed
            target.append({k: post.get(k) for k in ("slug","title","source","date","url","content")} | {"sha256": revision})
    return {"source": "https://center.study/api/download?sources=substack&format=json",
            "baselineCount": len(baseline), "editionCount": len(posts), "added": added, "changed": changed,
            "missingFromExport": sorted(baseline.keys() - by_slug.keys())}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("export", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--inventory", type=Path, default=Path("src/data/map/texts.jsonl"))
    args = parser.parse_args()
    delta = collect(json.loads(args.export.read_text()), [json.loads(l) for l in args.inventory.read_text().splitlines() if l])
    args.output.parent.mkdir(parents=True, exist_ok=True)
    temp = args.output.with_suffix(".tmp")
    temp.write_text(json.dumps(delta, ensure_ascii=False, indent=1) + "\n")
    temp.replace(args.output)
    print(f"{delta['editionCount']} published, {len(delta['added'])} additions, {len(delta['changed'])} revisions.")
