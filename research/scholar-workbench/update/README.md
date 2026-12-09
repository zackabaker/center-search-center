# Planning an edition update

The planner identifies source work, directly affected evidence records and edition-wide checks. It reads complete, comparable inventories for the same source IDs, such as two successive full GABlog/Substack exports. Each snapshot also captures the map and workbench evidence catalog at that point in time. Historical dependencies remain available after a passage, edge or concept disappears from the newer catalog.

Run these commands from the repository root. Save the first snapshot against the old map and workbench files before refreshing them.

```sh
python3 research/scholar-workbench/update/impact.py snapshot \
    --inventory old-export.json --sources gablog,substack --out before.json
python3 research/scholar-workbench/update/impact.py snapshot \
    --inventory new-export.json --sources gablog,substack --out after.json
python3 research/scholar-workbench/update/impact.py plan before.json after.json \
    --new-bodies new-export.json --out impact.json
python3 research/scholar-workbench/update/check_fixture.py
```

Inventories may be full JSON exports, arrays of full posts, or JSON Lines with a source slug, title, date, source and SHA-256 fingerprint. A shorter legacy map fingerprint can be compared using its shared 16 hexadecimal characters. `--sources` declares the scope of each complete input. When an export declares its included sources the planner checks that declaration. For an array or JSON Lines manifest, the supplier is responsible for completeness. The planner rejects a delta supplied as an inventory. A slug missing from the newer complete inventory is marked for retirement from this edition. A rename appears as a removal and addition unless resolved separately by the editor.

## Interpreting the queue

| Output | Work |
|---|---|
| `sourceWork` | Extract and check added or revised bodies. Reconsider dates, source, bylines and titles where supplied. Remove unavailable records from the scoped products. |
| `direct` | Recheck the named record and each listed reason. The planner looks at both snapshots, both ends of text links, map evidence, origin witnesses, repeated passages, hypotheses, candidate readings, challenges, source exceptions and claim reviews. Literal quote and anchor verification belongs to the respective evidence checker. |
| `possibleEarlierAttestations` | A new or revised text can precede a concept's current witness without being cited anywhere yet. The optional edition bodies narrow the date-compatible concepts by case-folded full name or registered spelling. The planner checks the body against its new-edition fingerprint. Without bodies it returns a date-only superset. These candidates still require source, speaker and sense review. |
| `global` | A changed corpus affects denominators, chronology, citation targets, floating candidate cutoffs, echo neighbors and comparative hypotheses. Rerun the listed producers or indexes even if no existing citation names the new text. A merge or strike also invalidates affected canonical IDs or evidence and the associated counts and rankings. |

Record IDs include the artifact kind and its natural key. Relation IDs include the evidence digest to separate different assertions involving the same endpoints. `coveredProductsBefore` and `coveredProductsAfter` list the optional scholarly outputs actually indexed. A product missing from both editions supplies no direct record IDs. The release-wide checks cover newly discoverable evidence and the blind-pair exercise. A new evidence schema needs an adapter before the planner can enumerate its direct dependencies. Coarse dates and overlapping intervals stay unordered; the origin audit reconciles undated evidence and other ambiguous cases.

## Boundaries of the existing updater

`scripts/fetch-new-posts.ts` reads the Substack feed and appends titles it has not seen. The existing refresh workflows trigger source builds. `research/scholar-workbench/collect_edition.py` compares a complete Substack export against the map's inventory, reports missing slugs and saves added or changed bodies. `scripts/map/check.py` takes supplied reader results, replaces rows for reread texts, verifies quoted wording, applies merge and strike controls and rebuilds map aggregates. The map prompt describes a proposed `scripts/update-map.ts`; the implementation inspected here uses the Python checker. A source fetch alone does not perform scholarly adjudication or rebuild this workbench.

This tool writes its requested snapshot or plan file. An editor can run the named checks and review surviving or withdrawn judgments before releasing the next edition. It does not modify an existing decision or install a scheduled job.
