# A reader’s atlas of Adam Katz

**Center Study research design · 8 December 2026**

Start with a question a reader can answer from the texts. When Katz brings back Gans’s surgeon asking for a scalpel nine years later, does the example still do the same work? A good atlas takes a reader from that question to two exact passages, lets them examine the years between, and identifies who made each interpretive connection.

## What is in the archive?

The full texts are already in the Center Study GitHub project. The two principal sources are sections of [src/data/ga_context.txt](../../src/data/ga_context.txt). Other files supply the larger archive. The [publication manifest](../../public/corpus-manifest.json) records a versioned edition with text checksums. The site offers a [download page](https://center.study/download) and a [full-text export for just GABlog and Substack](https://center.study/api/download?sources=gablog,substack&format=json). Build from these resources. Reach back to the original publisher or a Wayback capture to resolve a discrepancy or recover provenance.

| Inventory | GABlog | Bouvard Substack | What it measures |
|---|---:|---:|---|
| Local reading edition inspected | 464 | 181 | All local rendered records from the two venues |
| Local Katz/Bouvard study | 420 | 181 | 601 provisionally attributed posts through July 1, 2026 |
| Live archive on December 8 | 464 | 191 | 655 available venue records, within a wider archive of 2,084 texts and about 5.1 million words |
| Verified live Katz/Bouvard study | 420 | 191 | 611 after joining the complete December 8 export to the raw GABlog bylines |

The checkout and GitHub main have matching committed GABlog/Substack source blob d497e63cf60ae6280ef980b763783a41a4cdad49. The working copy adds two Substack entries. The production build also fetches the publisher's feed. Treat the published export as a separate dated input with its own checksum.

The GABlog source has **465 entries**. The raw handles are 420 adam, 22 ericgans, 21 Q, one amiracle and one missing. The reader parser skips the first raw entry, a guest post following a leading newline. *Ending White Guilt* is a Gans reprint. Preserve all venue records, with guests available as context. Store explicit authorship evidence, a work's publication date and its precision, and availability as full text, partial, link-only or unavailable. A byline identifies the post's contributor. Quotations and reported arguments require passage-level attribution.

The ten additional live Substack titles run from *Tokenizing Succession* on July 15 to *Linguistic Programming* on December 1. The intervening titles are *Totally Datatized Tributarianism*, *Rehearsal and Metascene*, *The Expectant Scene and the Parahost*, *Ritual, Juridical, Disciplinary*, *Language Apocalypse*, *Play at the End of Currency*, *Overlap, Inscripture, Discrete-ization* and *The Deferral of Violence-ism*. Persist the inventory difference by source ID and content revision on each run.

## The December edition and the original pilot

The live December 8 rebuild counted **611 eligible posts, 1,285,102 word tokens, 11,092 searchable paragraphs and 13,161 text windows**. The same 41 concept families yield **600 different proximity pairs**, 13,772 pair–window observations and 9,908 distinct pair–post combinations. Two link-only bodies contribute zero word tokens. These figures come from the full two-venue production export. The research workflow regenerates the database, viewer and dated edition receipt from that endpoint.

### Historical comparison

A deterministic pass over the 601 local posts counted **1,262,123 word tokens**, **12,925 consecutive 100-word windows**, **41 curated concept families** and **591 distinct pairs** with at least one same-window appearance. There were 27,666 matched occurrences and 9,552 distinct pair–post combinations. Two URL-only bodies contributed zero word tokens. Generated-cache and fresh-parser runs produced byte-identical pilot JSON on the measured checkout. The scoped canonical hash begins with 3cf010c773e9. These figures describe this dated experiment.

| Period | Posts using “idiom” or “idioms” | Occurrences per 10,000 word tokens |
|---|---:|---:|
| 2006–2010 | 27 of 100 | 8.62 |
| 2016–2020 | 14 of 240 | 0.46 |
| 2021–2025 | 81 of 161 | 10.98 |

The literal term **returns** after a quieter period. The interesting development is its company. The first observed window pairing the idiom family with debt or credit is in 2022, with support in 25 posts across the measured edition. In *Deferral, Debt and the Idiom*, Katz explicitly connects debt and the tokenization of deferral. Open that passage to investigate which part of the statistical pattern has an argumentative counterpart. The table shows three selected periods. It excludes 2011–2015 and partial 2026. [May 2025 essay](https://center.study/post/deferral-debt-and-the-idiom)

The pilot counted parsed body text, Unicode alphabetic words and internal apostrophes, excluded URL text and standalone numerals, and matched explicit aliases with longest-match precedence. Final short windows counted. Title hits, stemmed matches, paraphrases and sense labels need separate fields. *Trails of Attentionality* has zero literal occurrences of “attentionality” in its body under this rule, despite its title. Edge strength in the pilot is independent post support. An edge establishes textual proximity within the stated window.

## Two editorial trails

**Imperative exchange.** In November 2017, the scalpel illustrates a request answered by an ostensive presentation. The following paragraph distinguishes the imperative answered by another imperative and illustrates exchange with the center through prayer. In March 2026 Bouvard again credits Gans for the surgical example, generalizes it and explores a common root for finance and technology. A reader can inspect the recurring scene, attribution to Gans, proposed extension, and an editor’s cross-post comparison separately. Verify any direct self-citation independently. Prayer already appears in April 2017. [2017, paragraphs 7–8](https://center.study/post/declarative-imaginary#p-7) · [2026, paragraph 2](https://center.study/post/perfecting-the-imperative-and-imperative-exchange-originary-fintech#p-2) · [2026, paragraph 7](https://center.study/post/perfecting-the-imperative-and-imperative-exchange-originary-fintech#p-7) · [April 2017](https://center.study/post/sovereign-commands-anarchistic-demands-gablog#p-14)

**Debt to the center.** In 2006 Katz connects debt to the center with accepting responsibility for a situation one helped create. In 2020 he places it in an account of sacrifice and asymmetrical exchange. Let readers query the intervening essays and propose alternative trajectories. Two strong tests are the ritual and polling-defined political centers in a single 2006 paragraph, and Katz’s intellectual debt to Eric Gans elsewhere. Distinguishing the intended senses requires span-level context. [2006, paragraph 1](https://center.study/post/ga-as-the-thinking-of-the-center#p-1) · [2006, paragraph 7](https://center.study/post/ga-as-the-thinking-of-the-center#p-7) · [2020, paragraph 11](https://center.study/post/urbanomics#p-11) · [Counterexample](https://center.study/post/sovereign-commands-anarchistic-demands-gablog#p-16)

## Models from philosophy, literature and science

| Project | Adopt for Katz | Test or limitation |
|---|---|---|
| [Nietzsche Source](https://doc.nietzschesource.org/en/ekgwb), critical edition | Give each cited unit a stable address and its revision history. | The old citation must still recover the exact reading after a correction. |
| [InPhO Topic Explorer](https://www.hypershelf.org/sep/), Stanford Encyclopedia of Philosophy | Let a reader inspect an essay’s topic mixture at multiple resolutions. | Show contributing passages and test whether names make sense to a reader. |
| [LLooM, CHI 2024](https://hci.stanford.edu/publications/2024/Lam_LLooM_CHI24.pdf) | Induce unnamed motifs from unexplained passages. Retain inclusion criteria and counterexamples. | Mark an editorial label separately from Katz’s own terminology. |
| [Diachronic Word Usage Graphs](https://aclanthology.org/2021.emnlp-main.567/) | Have readers compare individual uses of “center” without seeing the date. Measure changing sense distributions afterward. | Always expose individual judgments, disagreements and sparse periods. |
| [Phylomemetic Patterns in Science Evolution](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0054847) | Link adjacent time-window clusters using shared terms and representative texts. | Require stability under different window sizes before labeling a split or convergence. |
| [FicSim, EMNLP 2025](https://aclanthology.org/2025.findings-emnlp.1375/) | Evaluate facets of similarity independently. | Test same vocabulary with opposing arguments and similar reasoning expressed in different terms. |
| [Georgetown CSET Map of Science](https://cset.georgetown.edu/publication/map-of-science/) | Carry a selection from whole-corpus overview down to individual sources, using citation and text signals. | Permit separate inspection of explicit reference and semantic resemblance. |

## Reader experience

| View | Reader action | Evidence on selection |
|---|---|---|
| Concept neighborhood | Choose a concept and a time range. Switch among local co-mention, explicit references, reviewed claims and editorial links. | Edge type, definition, direction when applicable, distinct supporting posts and passages. |
| Timeline | Compare share of eligible posts with mentions per 10,000 word tokens. Select early and late periods. | Numerator, denominator, missing or partial works, representative uses and exceptions. |
| Essay profile | Select a post to see terms, explicit references, later returns and its closest passages in other works. | Exact reference, author or speaker, direction, date, and adjacent reading context. |
| Concordance and sense comparison | Search a phrase, inspect every use, compare two senses or alternate phrasings. | Verbatim context, stable paragraph address, speaker, venue and edition. |

Open the atlas on a concrete concept with an evidence drawer visible. Readers can zoom out to the corpus and compare two periods. Pin coordinates across time windows, cap visible edges and expose how many were hidden. Offer a sortable keyboard-accessible table. Every selection should have a shareable URL recording edition, layers, range and selected items. Use mobile layouts that put evidence immediately below the selected result.

Rank the default neighborhood by independent post support. Offer association strength with smoothing and a minimum support rule so rare pairs cannot dominate. Mark first observed use by edition. To investigate a turning point, compare equal-post and equal-time windows, within-venue changes, duplicate-excluded results and uncertainty estimated by resampling whole works. The near succession of the two publication venues around 2020 confounds venue with time. A rise across that boundary is an invitation to compare passages.

## Data model and extraction

| Entity | Fields needed for an auditable reading |
|---|---|
| Work, publication and revision | Stable ID, source ID, venue, byline evidence, date interval and precision, source link, revision parent, raw and clean hashes, collection status and duplicate family. |
| Passage and lexical occurrence | Revision, canonical reader paragraph, original text, explicit offset unit, start/end offsets, word position, tokenizer, alias, concept/sense and attributed speaker. |
| Concept and sense | Stable ID, label type, versioned aliases, dated definitions, inclusion criteria, positive and negative examples, and merge/split history. |
| Claim and evidence | Directed subject/predicate/object, speaker, polarity, modality, exactly supporting spans on each side where needed, extractor version and reviewer decision. |
| Statistical observation | Concept or pair, text window, supporting works, numerator/denominator, method version and corpus edition. |

Begin with the 41 curated [concepts and editorial relations](../../src/data/guide/concepts.ts), glossary and accepted topics. Preserve the existing [reader paragraph anchors](../../src/lib/post-paragraphs.ts). Index case-folded Unicode word tokens, phrases and spelling variants with mappings back to verbatim text. Keep model subword tokens separately for batch sizing and budgets. Split unusually long paragraphs into sentence windows for retrieval while preserving paragraph IDs. Capture links, quotation spans and speakers before removing markup. Resolve repeated and retitled works by stable source IDs, hashes and reviewed near-duplicate matching.

1. Match aliases exhaustively, including title-only and body-only fields. Keep word forms, counts, offsets and unmatched examples.
2. Retrieve candidate paraphrases using lexical and embedding search. The existing [concept passage builder](../../scripts/generate-concept-passages.ts) and bounded cosine neighbors can nominate candidates. Their caps leave them unsuitable as corpus-wide counting methods.
3. Ask an extractor to return a predicate from a narrow set such as defines, distinguishes, attributes, generalizes or applies. Require a supporting span, speaker and modality, or an abstention.
4. Verify span alignment mechanically. Have an independent reviewer judge direction, voice and whether the text licenses the claim. Keep rejected proposals to prevent repeated mistakes.
5. Run concept induction on samples of passages that fit the vocabulary poorly. An editor can approve a motif with explicit inclusion criteria and representative exceptions. Separately test diachronic sense clusters with blind comparisons between actual uses.

## Updates, validation and release

Start with immutable snapshots of the repo and public export. Reconcile every source record to an inclusion or exclusion reason. Poll for new publication IDs and periodically scan the full source inventory for edits or deletions. The existing [15-minute watcher](../../.github/workflows/refresh-corpus.yml) compares the latest calendar day. The [weekly importer](../../scripts/fetch-new-posts.ts) matches titles and strips HTML. Same-day additions, retitles, silent edits and links require additional handling.

Queue by stable source ID and content hash. Unchanged content is a cache hit. A revision invalidates only its mentions, semantic extractions, incoming links requiring re-resolution and affected aggregates. Remove the old revision’s contribution before counting the new one. Reattach a reviewed span only when its quotation and context resolve uniquely. Publish versioned SQLite/FTS and small precomputed per-view JSON shards behind an atomic release manifest. Keep the previous valid edition and a rollback pointer. Model work runs outside the Next.js build. A newly ingested post can become available for literal search while interpretation is pending.

**Proposed evaluation.** Draw 240 passages across periods and both venues, including random passages with no alias hit, deliberate hard negatives and quoted speakers. Split by work and reprint family before tuning. Two readers label independently, then adjudicate. Measure mention precision and recall per concept, passage Recall@10, citation-span validity, speaker accuracy and directed-edge precision per predicate. Report denominators, uncertainty and abstentions. Aim for at least 90% adjudicated precision for automated relation proposals on held-out works. Expose reviewed relations publicly until individual predicates have enough evidence. Manually test whether a newcomer and a specialist can reconstruct the scalpel example.

**Rollout.** First deliver the reconciled catalog, searchable database and concordance. Next add the timeline, semantic neighborhood and evidence drawer with links from existing post and concept pages. Then add the two reviewed trails and evaluate inferred links. Exercise same-day additions, renames, an edited paragraph, stubs, duplicate works and failed or concurrent runs before production release. Publish last successful reconciliation date, known gaps and work awaiting review.

**Planning estimate.** With one engineer and a part-time editor, allow one week for inventory and indexing, one to two weeks for reader views and update tests, and two to four additional weeks for annotation and evaluated semantic layers. Archive recovery adds uncertainty. Double-read 30 passages to calibrate editorial effort. Run a stratified 50-post enrichment batch to measure actual input/output subword tokens and retries before projecting model spend. The lexical pass requires no model API calls.