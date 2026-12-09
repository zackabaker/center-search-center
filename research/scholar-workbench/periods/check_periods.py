"""Compare substantive map coverage with literal wording in attributable posts."""
import argparse
from collections import defaultdict
from hashlib import sha256
import importlib.util
import json
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
TERMS = {
    "deferral": r"\bdeferrals?\b",
    "idiom": r"\bidioms?\b",
    "imperative-exchange": r"\bimperative exchanges?\b",
    "originary-grammar": r"\boriginary grammars?\b",
    "resentment": r"\bresentment\b",
    "succession": r"\bsuccession\b",
}


def compare(repo, delta, overlay, helpers):
    posts = helpers.eligible(repo, json.loads(delta.read_text()))
    base = repo / "src/data/map/mentions.jsonl"
    mentions = [json.loads(line) for line in base.read_text().splitlines()]
    mentions.extend(json.loads(overlay.read_text())["mentions"])
    active = {(r["slug"], r["conceptId"]) for r in mentions if r["role"] != "mentions"}
    periods = defaultdict(list)
    for post in posts:
        year = re.search(r"\b(?:19|20)\d\d\b", post["date"] or "")
        if year:
            periods[int(year[0]) // 5 * 5].append(post)
    rows = []
    for name, expression in TERMS.items():
        rx = re.compile(expression, re.IGNORECASE)
        for year, documents in sorted(periods.items()):
            coded = literal = both = 0
            examples = []
            for post in sorted(documents, key=lambda d: d["slug"]):
                slug, body = post["slug"], post["content"]
                marked = (slug, name) in active
                paragraphs = [p for p in re.split(r"\n\n+",body) if p.strip() and not helpers.STRIP.search(p)]
                hit = next(((n,m) for n,p in enumerate(paragraphs,1) if (m := rx.search(p))), None)
                coded += marked
                literal += bool(hit)
                both += bool(hit and marked)
                if hit and not marked and len(examples) < 3:
                    n,m = hit
                    examples.append(dict(slug=slug, title=post["title"], paragraph=n, exact=m[0],
                                         start=m.start(), end=m.end(), bodySha256=sha256(body.encode()).hexdigest(),
                                         url=f"https://center.study/post/{slug}#p-{n}"))
            rows.append(dict(concept=name, periodStart=year, eligible=len(documents), coded=coded,
                             literal=literal, both=both, uncodedExamples=examples))
    return dict(eligible=len(posts), expressions=TERMS, cells=rows,
                scope="Distinct attributable GABlog and Substack posts, five-calendar-year bins. "+
                "Coded means at least one original or extension substantive role, before secondary skeptic judgments. "+
                "Literal means the listed expression matches a reading paragraph. Neither alone establishes philosophical commitment.")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--repo", type=Path, default=Path.cwd())
    ap.add_argument("--delta", type=Path, default=HERE.parent/"data/edition-delta.json")
    ap.add_argument("--overlay", type=Path, default=HERE.parent/"coverage/overlay.json")
    ap.add_argument("--echoes", type=Path, default=HERE.parent/"echoes/mine_echoes.py")
    ap.add_argument("--out", type=Path, default=HERE/"period-check.json")
    opt = ap.parse_args()
    spec = importlib.util.spec_from_file_location("echoes",opt.echoes)
    helpers = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(helpers)
    opt.out.write_text(json.dumps(compare(opt.repo,opt.delta,opt.overlay,helpers),indent=2,ensure_ascii=False)+"\n")
