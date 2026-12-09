# Center Study scholars’ workbench

Download [the Reading Desk](release/workbench.html) and open the HTML in a modern browser. It carries its evidence with it and works offline. Start with **Succession**, open the casebook, compare the June and July passages, then pin evidence for your own reading. For an independent exercise, download [Blind passage comparison](blind/index.html). It reveals the dates and works after you record your judgment.

[Six visual studies and illustrated gallery](visuals/README.md) · [Scholarly design, precedents and future editions](DESIGN.md) · [Six-passage opening reading](readings/METHODS.md) · [Research branch](https://github.com/zackabaker/center-search-center/tree/research/scholar-workbench)

## Contents and denominators

| Edition or study | Scope on December 9, 2026 |
|---|---|
| Original Fable map | 708 entries including books, PDFs and mixed GABlog bylines. Its 2,138 catalog entries include people, works and idioms as well as concepts. 6,592 coded mentions, 2,289 concept relations, 222 text links and 1,419 references. |
| New-post reading | All ten Substack posts added since the base map. 47 mentions, 18 concept relations, three explicit essay links and six proposed entries. All 68 quoted spans verified. [Edition changes](data/edition-delta.json) · [Coded passages](coverage/overlay.json) |
| Combined desk | 718 texts, 2,144 catalog entries, 6,639 coded roles, 2,307 concept relations, 225 text links and 1,419 references. The edition expands the archive's evidence through separately marked research and review layers. |
| Origins audit | 1,541 recorded first uses. Found earlier wording for 564, reviewed all 57 priority cases, verified 1,406 earlier excerpts. Twenty of the 708 mapped texts lack a usable date. [Methods, code and snapshot](origins/) |
| Predicate review | 40 claims across 38 works, sampled equally across four predicates. Includes exact sources, verdicts, reasons and reproduction inputs. [Claim reviews](skeptic/) |
| Hypothesis mining | 601 attributable GABlog/Substack posts present in the original map. 13,947 two-step paths examined, 496 candidates retained, eight diverse paths and four curated research questions. [Data and miner](discovery/) |
| Wording recurrence | 611 attributable GABlog and Substack posts including the ten additions. 81 passage pairs across 36 post pairs met the deterministic sample's criteria. One representative per post pair. [Paired evidence and miner](echoes/) |
| Period map | Concept-by-period counts or shares across 611 attributable posts. The six-concept [lexical comparison](periods/period-check.json) checks where a word occurs without a coded role. |
| Passage laboratory | 24 comparable pairs, six concepts, eight different essays per concept. Ratings, abstentions, reasons and exact source versions are exportable. [Study](blind/index.html) · [Builder](blind/build_pairs.py) |
| Editorial proposals | Two candidate concepts with hard negatives, two independent challenges and a six-passage reading of succession. [Reading files](readings/) |
| Corpus exceptions | 265 unadjudicated title-and-body matches for potentially missing tags, plus two struck matches. Attribution exceptions and 22 book/chapter overlaps. [Coverage audit](coverage/) |

The 601 and 611 counts restrict GABlog to the verified author handle and exclude PDFs/books; the 708 and 718 counts follow the base map's broader corpus definition. This edition does not attach dates to undated works or establish original coinages outside the archive. The recorded Fable build kept 10,800 items, dropped ten, including two whose evidence was absent, and recorded 268 strikes. Run-level billing is unavailable.

## Reproduction and contribution

- The [release workflow](../../.github/workflows/scholar-workbench-review.yml) records the exact build commands. Its research-branch build uses public sources, the frozen Fable files, the edition change set and the research layers. The project's production archive and primary map tables are independent of this review edition.
- The coverage, discovery, skeptical review, origins and echo folders contain their individual retrieval and verification methods. The reading cards include exact evidence and decision rules for scholar review.
- Export a notebook to exchange readings. The [contribution intake](contributions/) validates source versions and outputs a separately attributed review packet. The [update planner](update/) identifies direct and global rechecks when a post arrives, is edited or disappears, or an owner changes a decision.
- The standalone file runs without an account. Personal notes are held in the current browser. Export a reading to retain the work across browsers and editions. The research branch adds the owner route at `/map/workbench` for a deployment of this branch.
- To rebuild the blind study from a matching posts cache, run `python3 research/scholar-workbench/blind/build_pairs.py --delta research/scholar-workbench/data/edition-delta.json` from the repository root.
