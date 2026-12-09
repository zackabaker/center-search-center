"""Package the six scholarly visual studies as one offline HTML file."""
import argparse
import base64
import gzip
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
VIEWS = [
    ("origins", "Origins", "Did the phrase or the idea come first?", "Compare the first recorded use, an earlier literal match and an earlier use in the same sense."),
    ("neighbors", "Changing neighbors", "What changed around an idea?", "Watch the concepts attached to a selected term change across periods, then read the sentence behind each connection."),
    ("voices", "Intellectual interlocutors", "Whom is Katz reading, and how?", "Follow the works and thinkers Katz engages over time and inspect the passage that identifies the encounter."),
    ("echoes", "Returning passages", "What happens when words return?", "Align repeated wording in two essays and test a quotation, a revision or a new use in context."),
    ("anatomy", "Inside an essay", "Where does an argument turn?", "Follow concepts through the order of an essay's paragraphs, and compare the route taken in another work."),
    ("arguments", "Rival readings", "What would change your mind?", "Compare competing interpretations, their strongest witnesses and the observations that could distinguish them."),
]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--panels", type=Path, default=HERE/"panels")
    parser.add_argument("--output", type=Path, default=HERE/"visual-studies.html")
    args = parser.parse_args()
    studies = []
    for key, name, question, description in VIEWS:
        path = args.panels / (key + ".html")
        raw = path.read_bytes()
        compressed = gzip.compress(raw, compresslevel=9, mtime=0)
        studies.append(dict(id=key, name=name, question=question, description=description,
                            page=base64.b64encode(compressed).decode("ascii")))
    template = (HERE / "gallery.template.html").read_text()
    assert template.count("__GALLERY_DATA__") == 1
    args.output.write_text(template.replace("__GALLERY_DATA__", json.dumps(studies, separators=(",", ":"))))
    print(f"{len(studies)} visual studies, {args.output.stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
