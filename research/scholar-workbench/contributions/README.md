# Admit a reading for review

Open **My reading** in the Reading Desk, pin the passages behind an interpretation, and add notes or annotations. Select **Export JSON**. A notebook can cite both the archive map and its ten-post extension. Use the same Desk edition that supplied the pins.

With Python 3.9 or later, run the following from the repository root. Supply the delivered Reading Desk HTML, the canonical post cache and the corresponding edition delta. Choose an output filename in an existing directory. The map cache is a generated file. If the checkout has no matching cache, use the cache produced by the scholar-workbench release preparation. The release workflow also produces an edition-delta JSON with the ten full extension bodies and hashes; use that path if reading from a downloaded review package.

```sh
python3 research/scholar-workbench/contributions/intake.py my-reading.json \
  --workbench /path/to/workbench.html \
  --posts src/data/posts-cache.json \
  --delta research/scholar-workbench/data/edition-delta.json \
  --contributor "Scholar name or persistent identifier" \
  --output /path/to/reading-v1.packet.json
```

The command checks every selected evidence ID against the Desk’s embedded index and reconstructs its exact paragraph and half-open Unicode code-point range from the underlying source body. It compares the source’s SHA-256, quotation, title, attribution, date, venue and canonical link. It checks extension text against the delta’s full body hash. A removed source, changed body, unresolved paragraph, dangling comparison or empty reading stops intake before an output is created. Existing output files are never overwritten.

The JSON packet contains an immutable source citation list, reader notes, per-source annotations, comparison selections, edition fingerprints, the contributor’s attribution and a content-derived packet ID. A pin caption records the user’s selection context. The contributor name is self-reported; the packet hash identifies the contents. Naming a scholar has no authentication effect.

## Exchange and disagreement

Alice sends Bob her notebook export and optionally the corresponding review packet. Bob imports the notebook into his Desk to inspect the same passages, writes his own notes, and exports his copy. Bob runs intake under his own name with a new output filename. Their two packets can share the same citation spans and reach different conclusions. Either scholar can cite the other packet ID in their reading notes. The packets remain independent submissions for a later editorial decision.

If Alice revises her own reading, she supplies `--supersedes /path/to/reading-v1.packet.json` and a fresh `--output /path/to/reading-v2.packet.json`. The command verifies the earlier packet ID and contributor, increments the version, and includes that ID as the parent. To compare revisions, inspect their notes and annotation lists alongside the source citations. All processing is local. A separate editorial action is required to publish or merge a reading into the archive map.

## Verify the examples

The adjacent `example-reading.json` was downloaded from the Desk’s actual JSON export handler with one base-map pin from *Tokenization* and one extension pin from *Tokenizing Succession*. To exercise the command on it, substitute that path for `my-reading.json` in the command above. Its notes are identified as a demonstration. Unittest fixtures separately cover tampered quotes and metadata, stale or removed bodies, duplicate publication attempts, conflicting contributor identities, superseded packet integrity and divergent opinions.

```sh
python3 -m unittest discover -s research/scholar-workbench/contributions -p 'test_*.py'
```
