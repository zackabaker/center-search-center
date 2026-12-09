"""Build a fixed pilot for independent judgments about historically separated uses."""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path
import random
import re

HERE = Path(__file__).resolve().parent
CONCEPTS = ["deferral", "idiom", "imperative-exchange", "originary-grammar", "resentment", "succession"]
VERSION = "katz-usage-pairs-v1"


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def read_rows(path):
    return [json.loads(line) for line in path.read_text().splitlines() if line]


def pairs(repo, delta, echoes):
    spec = importlib.util.spec_from_file_location("echoes", echoes)
    helpers = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(helpers)
    docs = {p["slug"]: p for p in helpers.eligible(repo, json.loads(delta.read_text()))}
    map_dir = repo / "src/data/map"
    texts = {t["slug"]: t for t in read_rows(map_dir / "texts.jsonl")}
    names = {c["id"]: c["name"] for c in read_rows(map_dir / "concepts.jsonl")}
    pool = {key: {} for key in CONCEPTS}
    for row in read_rows(map_dir / "mentions.jsonl"):
        key, slug = row["conceptId"], row["slug"]
        if key not in pool or slug not in docs or slug in pool[key]:
            continue
        doc = docs[slug]
        year = re.search(r"\b(?:19|20)\d\d\b", texts[slug]["date"] or "")
        quote = row["sentence"]
        if not year or names[key].lower() not in quote.lower() or not 50 <= len(quote) <= 800:
            continue
        body = doc["content"]
        fingerprint = digest(body)
        if not fingerprint.startswith(texts[slug]["contentHash"]):
            continue
        paragraphs = [p for p in re.split(r"\n\n+", body) if p.strip() and not helpers.STRIP.search(p)]
        locations = [(n, p) for n, p in enumerate(paragraphs, 1) if quote in p]
        if len(locations) != 1:
            continue
        number, paragraph = locations[0]
        start = paragraph.index(quote)
        pool[key][slug] = dict(slug=slug, title=doc["title"], date=texts[slug]["date"],
                               year=int(year[0]), quote=quote, paragraph=number,
                               start=start, end=start+len(quote), bodySha256=fingerprint,
                               url=f"https://center.study/post/{slug}#p-{number}", context=paragraph)
    output = []
    for key, by_slug in pool.items():
        candidates = sorted(by_slug.values(), key=lambda w: (w["year"], w["slug"]))
        # Each stratum is four different posts from the shortest available window at its end.
        early, late = candidates[:4], candidates[-4:]
        if len(candidates) < 8 or early[-1]["year"] >= late[0]["year"]:
            continue
        rng = random.Random(VERSION + "/" + key)
        rng.shuffle(early)
        rng.shuffle(late)
        groups = [("early–early", early[0],early[1]), ("late–late",late[0],late[1]),
                  ("early–late",early[2],late[2]), ("early–late",early[3],late[3])]
        for stratum,left,right in groups:
            uid = digest(VERSION + key + left["slug"] + right["slug"])[:20]
            output.append(dict(id=uid, concept=names[key], stratum=stratum, witnesses=[left,right]))
    return dict(version=VERSION, pairs=output)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--repo", type=Path, default=Path.cwd())
    cli.add_argument("--delta", type=Path, required=True)
    cli.add_argument("--echoes", type=Path, default=HERE.parent / "echoes/mine_echoes.py")
    cli.add_argument("--output", type=Path, default=HERE / "index.html")
    args = cli.parse_args()
    study = pairs(args.repo, args.delta, args.echoes)
    if not study["pairs"]:
        raise ValueError("No eligible pairs. Check the source snapshot.")
    encoded = json.dumps(study, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    assert "__STUDY__" in (template := (HERE / "blind.template.html").read_text())
    args.output.write_text(template.replace("__STUDY__", encoded))
    print(len(study["pairs"]), "source pairs", len({p["concept"] for p in study["pairs"]}), "concepts")
