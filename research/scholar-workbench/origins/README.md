# Earlier uses of the map's vocabulary

The December 9 audit compares the recorded first-use passages in the archive map with the text of earlier, dated documents in the same map. Every earlier witness links to a reading paragraph through `/post/{slug}#p-{paragraph}`. Its exact surface wording, a contiguous source excerpt, Unicode code-point offsets, the document's full SHA-256 and its byline evidence travel together. A reviewer can recover the broader argument from the source paragraph.

## Snapshot

The map contained 2,138 concepts and 1,541 with a recorded first-use passage. All 1,541 recorded passages matched a reader paragraph after whitespace normalization. Of 708 mapped texts, 688 had dates. The audit found an earlier dated literal use or registered spelling for 564 concepts. For 935 concepts the search returned no earlier wording. Another 42 recorded attestations had no usable date themselves. These counts describe this version of the archive; a predecessor in an undated essay, in an omitted text, under an unregistered spelling, or through different wording may still exist.

The priority cohort consists of 189 shown, proposed concepts with multiword names and dated first-use claims. For 57 of them, the full name occurred in a text from an earlier calendar year. All 57 received a targeted editorial comparison. Of 59 reviewed witnesses, 26 use the concept in a comparable sense, 15 contain the wording in a different construction, sense or use, and 18 remain unresolved. These are judgments made by a research agent. A judgment belongs to a specified witness, with an explicit reason and a body hash.

Two contrasts explain why a second witness can matter. In 2017, the match for “originary debt” falls inside “originary debt-free condition.” An April 2023 passage discusses the positive concept of originary debt before the map's November 2023 passage. Likewise, an early occurrence of the registered spelling “PC” denotes a computer, while another GABlog passage spells out political correctness in a discussion of language. For “singularized succession,” paragraph 17 of *Staged Succession* explicitly names the model in April 2021, before the map's reference to the spring 2023 coauthored paper.

## Rebuild

The script uses Python 3.9+ and its standard library. Run from the repository root with a generated posts cache matching the map's document fingerprints.

```sh
python3 research/scholar-workbench/origins/audit_origins.py \
    --repo . --as-of 2026-12-09 --out /tmp/origins.json
```

The committed compressed result expands to the same UTF-8 JSON. Supplying an output ending in `.gz` produces a timestamp-free gzip. The script checks the body fingerprint and date of every map text. A review with a changed body, paragraph, matched surface or missing exact witness blocks the build until it is re-examined. The result records the map inputs, the GABlog byline-section fingerprint and the fingerprint of the mapped subset of the cache.

## Reading the data

- `records[].conceptId` joins to the existing map. `mapFirstUse` preserves its supplied passage, and `mapEvidence` gives the reader's paragraph. The original first-use field serves as the comparison point.
- `baselineEligible` identifies the 189; `baseline57` identifies earlier full-name occurrences in a strictly earlier calendar year. Registered spellings and same-year disjoint months/days expand the secondary search.
- `earlierDocs` counts distinct documents containing an anchored earlier match. `earlierKatzDocs` restricts the count to the Katz byline category. An attributed text may quote another speaker. Texts without a date sit outside the chronological comparison. A month denotes the whole month and a year the whole year. A season is conservatively assigned the widest safe bounds, its calendar year.
- `earlierEvidence` stores the first three witnesses, the earliest passage per registered spelling and attribution category, and pinned reviewed witnesses. Within a matching document it uses the first occurrence in a reader paragraph. Tied dates have a stable slug ordering with no inferred priority. `span` and `excerptSpan` give zero-based, end-exclusive positions in the original reading text.
- `review` contains the first selected witness judgment and any `additionalWitnesses`. `status` mirrors the primary witness assessment when reviewed. A concept record can also contain a second witness with a different verdict. `sense-undecided` with `review: null` identifies a candidate awaiting review. The `coverage` object records the scope and interpretation.

The search preserves punctuation, requires word boundaries and uses explicit registered spellings. It ignores case and collapses whitespace. Hyphenated compounds and incomplete phrases can match under these rules. Read the recorded excerpt before using an occurrence as evidence for a concept. This audit establishes precedence between the identified passages; establishing an author's coinage requires additional historical evidence.
