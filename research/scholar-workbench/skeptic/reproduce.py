"""Rebuild the directional-claim audit using the mapped source edition and saved judgments."""
import argparse
import hashlib
import json
import re
from collections import Counter
from pathlib import Path

BASE = Path(__file__).resolve().parent
SEED = "center-study-fable-direction-review-20261209-v1"
KINDS = ["follows from", "replaces", "is the same as", "coins"]


def digest(value):
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def compact(row):
    return json.dumps(row, ensure_ascii=False, separators=(",", ":"))


def jsonl(path):
    return [json.loads(line) for line in path.read_text().splitlines() if line]


def evidence_span(body, wording):
    pattern = r"\s+".join(re.escape(word) for word in wording.split())
    matches = list(re.finditer(pattern, body))
    if len(matches) != 1:
        raise ValueError(f"Expected one source match; found {len(matches)} for {wording[:80]}")
    hit = matches[0]
    return {"start": hit.start(), "end": hit.end(), "text": hit.group()}


def reader_paragraph(body, start):
    offset = number = 0
    strip = re.compile(r"Thanks for reading Center Study Center|Thanks for reading GA Newsletter|reader-supported publication|^Subscribe$|^Share$")
    for text in re.split(r"\n\n+", body):
        position = body.index(text, offset)
        offset = position + len(text)
        if text.strip() and not strip.search(text):
            number += 1
            if position <= start < offset:
                return number
    raise ValueError("Evidence has no reader paragraph")


def main():
    options = argparse.ArgumentParser(description=__doc__)
    options.add_argument("--repo", type=Path, required=True, help="Checkout with src/data/posts-cache.json and the audited map")
    options.add_argument("--output", type=Path, help="Write rebuilt review rows here. Default verifies the committed JSONL.")
    args = options.parse_args()
    maps = args.repo / "src/data/map"
    tables = jsonl(maps / "concept-links.jsonl") + jsonl(maps / "mentions.jsonl")
    concepts = {c["id"]: c["name"] for c in jsonl(maps / "concepts.jsonl")}
    editions = {t["slug"]: t["contentHash"] for t in jsonl(maps / "texts.jsonl")}
    cached = json.loads((args.repo / "src/data/posts-cache.json").read_text())
    posts = {p["slug"]: p for p in (cached if isinstance(cached, list) else cached["posts"])}
    inputs = {i["id"]: i for i in jsonl(BASE / "review-inputs.jsonl")}
    decisions = {r[0]: r[1:] for r in (s.split("\t") for s in (BASE/"decisions.tsv").read_text().splitlines())}
    summary = json.loads((BASE/"claim-review-summary.json").read_text())
    output = []
    for index, kind in enumerate(KINDS, start=1):
        pool = [r for r in tables if r.get("kind", r.get("role")) == kind]
        assert len(pool) == summary["strata"][kind]["population"], "Map population differs from audited snapshot"
        signature = lambda r: json.dumps(r, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
        sample = sorted(pool, key=lambda r: digest(SEED+"\0"+signature(r)))[:10]
        for position, record in enumerate(sample, start=1):
            id_ = f"{index}.{position:02d}"
            inp = inputs[id_]
            assert inp["originalRecord"] == record, f"Changed sample for {id_}"
            slug = record["slug"]
            post = posts[slug]
            body = post["content"]
            body_hash = digest(body)
            assert body_hash == inp["bodySha256"] and body_hash[:16] == editions[slug], f"Changed edition for {slug}"
            span = evidence_span(body, record["sentence"])
            paragraph = reader_paragraph(body, span["start"])
            if kind == "coins":
                ref = ["m", record["conceptId"], slug, kind]
                claim = f'this post coins “{concepts[record["conceptId"]]}”'
            else:
                ref = ["p", record["a"], record["b"], slug, kind]
                claim = concepts[record["a"]] + " " + kind + " " + concepts[record["b"]]
            verdict, tag, reason, reading = decisions[id_]
            row = {"id":"fable-skeptic-"+id_,"ref":ref,"kind":kind,"slug":slug,"source":post["source"],"date":post["date"],"claim":claim,"readerParagraph":paragraph,"url":f"https://center.study/post/{slug}#p-{paragraph}","recordHash":digest(signature(record)),"bodySha256":body_hash,"evidence":span,"verdict":verdict,"tag":tag,"reason":reason,"reading":reading}
            if inp.get("additional"):
                evidence = []
                for extra in inp["additional"]:
                    other = posts[extra["slug"]]
                    other_hash = digest(other["content"])
                    assert other_hash == extra["bodySha256"]
                    hit = evidence_span(other["content"], extra["text"])
                    n = reader_paragraph(other["content"], hit["start"])
                    evidence.append({"slug":other["slug"],"date":other["date"],"readerParagraph":n,"url":f'https://center.study/post/{other["slug"]}#p-{n}',"bodySha256":other_hash,**hit})
                row["additionalEvidence"] = evidence
            output.append(row)
        observed = Counter(r["verdict"] for r in output if r["kind"] == kind)
        assert all(observed[label] == n for label,n in summary["strata"][kind]["verdicts"].items())
    encoded = "".join(compact(row)+"\n" for row in output)
    if args.output:
        args.output.write_text(encoded)
    else:
        assert encoded == (BASE/"claim-reviews.jsonl").read_text(), "Review JSONL differs"
    print(f"Verified {len(output)} source records and {sum(len(r.get('additionalEvidence',[])) for r in output)} additional spans.")


if __name__ == "__main__":
    main()
