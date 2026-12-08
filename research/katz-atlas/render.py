"""Render an atlas JSON edition as one self-contained HTML document."""
import argparse
import base64
import gzip
import html
import json
import re
from collections import defaultdict
from pathlib import Path


def byline_ledger(raw):
    block = raw.split("<generative_anthropology_blog>", 1)[1].split("</generative_anthropology_blog>", 1)[0]
    handles = defaultdict(list)
    for entry in re.split(r"(?m)^Title: ", block)[1:]:
        title = html.unescape(entry.splitlines()[0].strip())
        match = re.search(r"(?m)^Author: ([^\n]+)$", entry.partition("Article: ")[0])
        handles[title].append(match.group(1).strip() if match else "unknown")
    return dict(handles)


def main():
    script_dir = Path(__file__).resolve().parent
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dataset", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--raw", type=Path, default=script_dir.parents[1] / "src/data/ga_context.txt")
    args = parser.parse_args()
    data = json.loads(args.dataset.read_text(encoding="utf-8"))
    if not data.get("posts") or not data.get("concepts") or data.get("schemaVersion") != 1:
        parser.error("Expected a nonempty version 1 atlas dataset")
    encoded = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    packed = base64.b64encode(gzip.compress(encoded, mtime=0)).decode("ascii")
    ledger = json.dumps(byline_ledger(args.raw.read_text(encoding="utf-8")), ensure_ascii=False, separators=(",", ":"))
    safe_ledger = ledger.replace("&", "\\u0026").replace("<", "\\u003c").replace(">", "\\u003e")
    template = (script_dir / "atlas.template.html").read_text(encoding="utf-8")
    for marker, value in [("__KATZ_DATASET_JSON__", packed), ("__KATZ_BYLINES__", safe_ledger)]:
        if template.count(marker) != 1:
            raise ValueError(f"Expected one {marker} placeholder")
        template = template.replace(marker, value)
    args.output.write_text(template, encoding="utf-8")


if __name__ == "__main__":
    main()
