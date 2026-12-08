#!/usr/bin/env python3
"""Build a Katz Atlas SQLite snapshot beside build_atlas.py (Python 3.9+, FTS5).

From a Center Study checkout containing the matching raw corpus and concept catalog:

  curl -fsSL 'https://center.study/api/download?sources=gablog,substack' -o /tmp/posts.json
  python3 research/katz-atlas/build_db.py --repo . --posts /tmp/posts.json --output /tmp/katz.sqlite

Optional --atlas /tmp/atlas.json verifies and reuses a lexical atlas built from this snapshot.
The download JSON envelope and the bare posts-cache.json array are both accepted. Without
--posts, run the reader's project parser locally (requires the repo's Node dependencies).
The raw GABlog handle allowlist in build_atlas.load_inputs excludes guest authors. Substack
is scoped by publication; mixed voices within a post are retained. Rebuild after a corpus
or dictionary change. Each invocation atomically replaces a complete SQLite snapshot.
"""
import argparse
import hashlib
import itertools
import json
import os
import re
import sqlite3
import tempfile
from bisect import bisect_right
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import quote

import build_atlas as lexical

SCHEMA = """
CREATE TABLE metadata(key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID;
CREATE TABLE document(
    id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, title TEXT NOT NULL, source TEXT NOT NULL,
    date_text TEXT, year INTEGER, url TEXT NOT NULL, original_url TEXT, legacy_slug TEXT,
    tokens INTEGER NOT NULL, body_codepoints INTEGER NOT NULL, body_sha256 TEXT NOT NULL
);
CREATE TABLE paragraph(
    id INTEGER PRIMARY KEY, document_id INTEGER NOT NULL REFERENCES document, body_index INTEGER NOT NULL,
    reader_index INTEGER, start_cp INTEGER NOT NULL, end_cp INTEGER NOT NULL, body TEXT NOT NULL,
    UNIQUE(document_id, body_index), UNIQUE(document_id, reader_index)
);
CREATE VIRTUAL TABLE paragraph_fts USING fts5(body, content='paragraph', content_rowid='id',
    tokenize='unicode61 remove_diacritics 0');
CREATE TABLE concept(id TEXT PRIMARY KEY, label TEXT NOT NULL) WITHOUT ROWID;
CREATE TABLE alias(
    spelling TEXT PRIMARY KEY, concept_id TEXT NOT NULL REFERENCES concept
) WITHOUT ROWID;
CREATE TABLE occurrence(
    id INTEGER PRIMARY KEY, concept_id TEXT NOT NULL REFERENCES concept,
    document_id INTEGER NOT NULL REFERENCES document, first_paragraph INTEGER NOT NULL REFERENCES paragraph,
    last_paragraph INTEGER NOT NULL REFERENCES paragraph, first_token INTEGER NOT NULL,
    last_token INTEGER NOT NULL, start_cp INTEGER NOT NULL, end_cp INTEGER NOT NULL, window_no INTEGER
);
CREATE TABLE pair(
    id INTEGER PRIMARY KEY, a TEXT NOT NULL REFERENCES concept, b TEXT NOT NULL REFERENCES concept,
    UNIQUE(a,b), CHECK (a<b)
);
CREATE TABLE pair_window(
    pair_id INTEGER NOT NULL REFERENCES pair, document_id INTEGER NOT NULL REFERENCES document,
    window_no INTEGER NOT NULL, PRIMARY KEY(pair_id,document_id,window_no)
) WITHOUT ROWID;
CREATE INDEX occurrence_by_doc_window ON occurrence(document_id,window_no,concept_id);
CREATE INDEX occurrence_by_concept ON occurrence(concept_id,document_id);
CREATE VIEW document_mention AS SELECT document_id,concept_id,count(*) AS mentions
    FROM occurrence GROUP BY concept_id,document_id;
CREATE VIEW pair_document AS SELECT pair_id,document_id,count(*) AS windows,
    min(window_no) AS first_window FROM pair_window GROUP BY pair_id,document_id;
CREATE VIEW passage AS SELECT p.*,d.slug,d.title,d.source,d.date_text,d.year,
    CASE WHEN p.reader_index IS NULL OR trim(p.body)='---' THEN d.url
         ELSE d.url || '#p-' || p.reader_index END AS url
    FROM paragraph p JOIN document d ON p.document_id=d.id;
"""

# Mirror src/lib/post-paragraphs.ts. Offsets refer to the exact parsed body, including Markdown.
BREAK = re.compile(r"\n{2,}")
STRIP = re.compile(
    r"Thanks for reading Center Study Center|Thanks for reading GA Newsletter|"
    r"reader-supported publication|^Subscribe$|^Share$"
)


def hash_bytes(data):
    return hashlib.sha256(data).hexdigest()


def iter_paragraphs(body):
    start = 0
    for gap in BREAK.finditer(body):
        if body[start:gap.start()].strip():
            yield start, gap.start()
        start = gap.end()
    if body[start:].strip():
        yield start, len(body)


def add_paragraphs(db, doc_id, body):
    starts, ids = [], []
    reader_index = 0
    for body_index, (start, end) in enumerate(iter_paragraphs(body), 1):
        block = body[start:end]
        visible = not STRIP.search(block)
        if visible:
            reader_index += 1
        values = (doc_id, body_index, reader_index if visible else None, start, end, block)
        cursor = db.execute("INSERT INTO paragraph VALUES(NULL,?,?,?,?,?,?)", values)
        starts.append(start)
        ids.append(cursor.lastrowid)
    return starts, ids


def add_document(db, row, source, doc_id, pair_ids, matcher, window_size):
    slug = row["slug"]
    for field in ("title", "source", "date"):
        if row[field] != source.get(field):
            raise ValueError(f"{slug}: {field} differs between parsed input and atlas")
    body = source["content"]
    url = "https://center.study/post/" + quote(slug, safe="")
    values = (doc_id, slug, row["title"], row["source"], row["date"], row["year"], url,
              source.get("url"), source.get("legacySlug"), row["tokens"], len(body), hash_bytes(body.encode()))
    db.execute("INSERT INTO document VALUES(?,?,?,?,?,?,?,?,?,?,?,?)", values)
    starts, para_ids = add_paragraphs(db, doc_id, body)
    masked = lexical.URL.sub(lambda m: " " * len(m.group()), body)
    words = list(lexical.WORD.finditer(masked))
    if len(words) != row["tokens"]:
        raise ValueError(f"{slug}: token count differs from atlas")
    counts = Counter()
    windows = defaultdict(set)
    records = []
    for concept, first, last in lexical.matches(body, words, matcher):
        start, end = words[first].start(), words[last].end()
        p1 = para_ids[bisect_right(starts, start) - 1]
        p2 = para_ids[bisect_right(starts, end - 1) - 1]
        window = first // window_size if first // window_size == last // window_size else None
        records.append((concept, doc_id, p1, p2, first, last, start, end, window))
        counts[concept] += 1
        if window is not None:
            windows[window].add(concept)
    if dict(counts) != row["mentions"]:
        raise ValueError(f"{slug}: mention counts differ from atlas")
    db.executemany("INSERT INTO occurrence VALUES(NULL,?,?,?,?,?,?,?,?,?)", records)
    db.executemany("INSERT INTO pair_window VALUES(?,?,?)",
                   ((pair_ids[pair], doc_id, window)
                    for window, concepts in windows.items()
                    for pair in itertools.combinations(sorted(concepts), 2)))


def validate(db, atlas, pair_ids):
    facts = defaultdict(dict)
    for pair_id, slug, n in db.execute(
        "SELECT p.pair_id,d.slug,p.windows FROM pair_document p JOIN document d ON d.id=p.document_id"
    ):
        facts[pair_id][slug] = n
    for pair in atlas["pairs"]:
        counts = facts[pair_ids[pair["a"], pair["b"]]]
        if (len(counts) != pair["posts"] or sum(counts.values()) != pair["windows"]
                or set(counts) != set(pair["postSlugs"])):
            raise ValueError(f"Window support differs for {pair['a']} and {pair['b']}")
    totals = db.execute("SELECT count(*),coalesce(sum(tokens),0) FROM document").fetchone()
    if totals != (atlas["summary"]["posts"], atlas["summary"]["tokens"]):
        raise ValueError("Document summary differs from atlas")
    unmatched = db.execute("""
        SELECT count(*) FROM occurrence o
        JOIN paragraph a ON o.first_paragraph=a.id JOIN paragraph b ON o.last_paragraph=b.id
        WHERE o.start_cp<a.start_cp OR o.start_cp>=a.end_cp OR o.end_cp<=b.start_cp OR o.end_cp>b.end_cp
    """).fetchone()[0]
    if unmatched or db.execute("PRAGMA foreign_key_check").fetchone():
        raise ValueError("Invalid passage offsets or missing references")
    db.execute("INSERT INTO paragraph_fts(paragraph_fts,rank) VALUES('integrity-check',1)")
    if db.execute("PRAGMA integrity_check").fetchone()[0] != "ok":
        raise ValueError("Database integrity check failed")


def populate(db, atlas, source_rows, atlas_hash):
    db.execute("PRAGMA foreign_keys=ON")
    db.executescript(SCHEMA)
    if atlas["schemaVersion"] != 1 or atlas["method"]["windowTokens"] != lexical.WINDOW:
        raise ValueError("Atlas schema or window size differs from builder")
    concepts = atlas["concepts"]
    aliases = {c["id"]: c["aliases"] for c in concepts}
    if aliases != {key: value.split("|") for key, value in lexical.ALIASES.items()}:
        raise ValueError("Atlas dictionary differs from lexical builder")
    for c in concepts:
        db.execute("INSERT INTO concept VALUES(?,?)", (c["id"], c["label"]))
        db.executemany("INSERT INTO alias VALUES(?,?)", ((a, c["id"]) for a in c["aliases"]))
    pair_ids = {}
    for pair in atlas["pairs"]:
        k = (pair["a"], pair["b"])
        pair_ids[k] = db.execute("INSERT INTO pair VALUES(NULL,?,?)", k).lastrowid
    selected = {r["slug"] for r in atlas["posts"]}
    sources = {}
    for row in source_rows:
        if row.get("source") in ("gablog", "substack") and row["slug"] in selected:
            if row["slug"] in sources:
                raise ValueError(f"Duplicate input slug: {row['slug']}")
            sources[row["slug"]] = row
    if set(sources) != selected:
        raise ValueError("Parsed input is missing documents included in the atlas")
    source_hash = hashlib.sha256()
    matcher = lexical.alias_index()
    for doc_id, row in enumerate(sorted(atlas["posts"], key=lambda p: p["slug"]), 1):
        src = sources[row["slug"]]
        fields = [src[k] for k in ("slug", "title", "source", "date", "content")]
        source_hash.update(json.dumps(fields, ensure_ascii=False).encode() + b"\n")
        add_document(db, row, src, doc_id, pair_ids, matcher, lexical.WINDOW)
    if source_hash.hexdigest() != atlas["method"]["scopedCanonicalSha256"]:
        raise ValueError("Scoped canonical source hash differs from the atlas")
    canonical_aliases = json.dumps(aliases, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    meta = {
        "schema_version": "1", "scope": atlas["scope"], "atlas_sha256": atlas_hash,
        "dictionary_sha256": hash_bytes(canonical_aliases.encode()), "dictionary_json": canonical_aliases,
        "lexical_builder_sha256": hash_bytes(Path(lexical.__file__).read_bytes()),
        "sqlite_builder_sha256": hash_bytes(Path(__file__).read_bytes()),
        "raw_sha256_from_atlas": atlas["method"]["rawSha256"],
        "scoped_source_sha256": source_hash.hexdigest(), "window_tokens": str(lexical.WINDOW),
        "matching": atlas["method"]["words"], "relations": atlas["method"]["edge"],
        "coordinates": "Body offsets are zero-based Unicode code points with exclusive end. Token indices "
                       "and consecutive windows start at zero. Body/reader paragraph indices start at one.",
        "paragraphs": "Blank-line-delimited parsed blocks. Raw markup retained. Reader numbering follows "
                      "src/lib/post-paragraphs.ts; revisions can move live anchors. Dividers and filtered "
                      "blocks link to the whole post. FTS5 unicode61 and lexical alias tokenizers differ.",
        "attribution": "Authorship is assigned at post level; quoted prose and boilerplate can match.",
    }
    db.executemany("INSERT INTO metadata VALUES(?,?)", sorted(meta.items()))
    db.execute("INSERT INTO paragraph_fts(paragraph_fts) VALUES('rebuild')")
    validate(db, atlas, pair_ids)
    return {t: db.execute("SELECT count(*) FROM " + t).fetchone()[0]
            for t in ("document", "paragraph", "concept", "alias", "occurrence", "document_mention",
                      "pair", "pair_window", "pair_document")}


def read_inputs(atlas_path, posts_path, repo):
    # load_inputs performs the raw GABlog author join and rejects ambiguous author/title matches.
    # The public export wraps posts in an envelope; the site cache uses a bare JSON array.
    with tempfile.TemporaryDirectory() as staging:
        normalized = posts_path
        if posts_path:
            payload = json.loads(posts_path.read_bytes())
            if isinstance(payload, dict):
                posts = payload.get("posts")
                if not isinstance(posts, list) or payload.get("count", len(posts)) != len(posts):
                    raise ValueError("Invalid Center Study JSON export: expected posts array and matching count")
                normalized = Path(staging) / "posts.json"
                normalized.write_text(json.dumps(posts, ensure_ascii=False), encoding="utf-8")
            elif not isinstance(payload, list):
                raise ValueError("Expected a Center Study download object or posts-cache array")
        raw, selected, _ = lexical.load_inputs(repo, normalized)
        if atlas_path is None:
            atlas = lexical.build(repo, normalized)
            atlas_bytes = (json.dumps(atlas, ensure_ascii=False, separators=(",", ":")) + "\n").encode()
        else:
            atlas_bytes = atlas_path.read_bytes()
            atlas = json.loads(atlas_bytes)
    if atlas["method"]["rawSha256"] != hash_bytes(raw):
        raise ValueError("Raw corpus differs from the lexical atlas: build against the matching snapshot")
    if {row["slug"] for row in selected} != {row["slug"] for row in atlas["posts"]}:
        raise ValueError("Atlas document set differs from corpus selected by raw bylines and publication")
    return atlas, selected, hash_bytes(atlas_bytes)


def build(atlas_path, posts_path, repo, output):
    atlas, source_rows, atlas_hash = read_inputs(atlas_path, posts_path, repo)
    output.parent.mkdir(parents=True, exist_ok=True)
    fd, temp_name = tempfile.mkstemp(prefix=output.name + ".", suffix=".tmp", dir=output.parent)
    os.close(fd)
    try:
        db = sqlite3.connect(temp_name)
        try:
            summary = populate(db, atlas, source_rows, atlas_hash)
            db.commit()
        finally:
            db.close()
        os.replace(temp_name, output)
    finally:
        Path(temp_name).unlink(missing_ok=True)
    return summary


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--atlas", type=Path, help="Optional matching JSON from build_atlas.py.")
    cli.add_argument("--posts", type=Path, help="Public download JSON, parsed post array or posts-cache.json. "
                     "Omit to run the project parser; that mode requires installed project dependencies.")
    cli.add_argument("--repo", type=Path, default=Path.cwd(), help="Project root containing tracked raw bylines and concept catalog.")
    cli.add_argument("--output", required=True, type=Path)
    opt = cli.parse_args()
    inputs = [Path(lexical.__file__), Path(__file__), opt.repo / "src/data/ga_context.txt"]
    inputs.extend(p for p in (opt.atlas, opt.posts) if p)
    if opt.output.resolve() in {p.resolve() for p in inputs}:
        cli.error("Output must differ from input files")
    print(json.dumps(build(opt.atlas, opt.posts, opt.repo, opt.output), indent=2))
