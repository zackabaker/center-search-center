# Katz corpus atlas

The atlas lets you select a concept, see which other terms occur near it, filter by venue or year, and open the passages behind a connection. The timeline shows the share of eligible posts containing the selected vocabulary. A lexical pairing records two concept families in the same 100-word window. Interpreting a relationship requires reading the supporting text.

- [Research design and findings](DESIGN.md)
- [Standalone reader](../../public/katz-atlas.html). Download the HTML and open it in a current browser. Its embedded edition works offline. **Change dataset** can load the newest public export or a local copy.
- [Full-text source archive](../../src/data/ga_context.txt) and [live two-venue JSON](https://center.study/api/download?sources=gablog,substack&format=json).
- [Verified research builds](https://github.com/zackabaker/center-search-center/actions?query=branch%3Aresearch%2Fkatz-corpus-atlas+workflow%3A%22Build+Katz+atlas+from+the+published+archive%22). The artifact contains the standalone current reader, JSON measurements, full-text SQLite database and an edition receipt.
- [Example SQL queries](atlas_queries.sql) for phrase searches, concept occurrences and co-mentions.

## Rebuild locally

From the repository root, with Python 3 and SQLite FTS5 available, run:

```sh
mkdir -p /tmp/katz-atlas
curl -fLsS 'https://center.study/api/download?sources=gablog,substack&format=json' -o /tmp/katz-atlas/source.json
python3 research/katz-atlas/build_atlas.py --repo . --posts /tmp/katz-atlas/source.json --output /tmp/katz-atlas/atlas.json
python3 research/katz-atlas/build_db.py --repo . --posts /tmp/katz-atlas/source.json --atlas /tmp/katz-atlas/atlas.json --output /tmp/katz-atlas/atlas.sqlite
python3 research/katz-atlas/render.py /tmp/katz-atlas/atlas.json /tmp/katz-atlas/atlas.html
```

The byline join uses the tracked GABlog author handles, and Substack uses the publication attribution available in the export. Historical snapshots can be rebuilt with a saved export. Preserve that file and the code revision for comparisons. The production research design describes original HTML and byline reconciliation, revision-aware citations, semantic discovery and editorial review.