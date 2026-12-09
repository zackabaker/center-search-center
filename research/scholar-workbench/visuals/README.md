# Six visual studies of the Katz corpus

Download [Visual Studies](release/visual-studies.html) and open it in a current browser. Each view uses real passages from the research edition. Select a mark, open the paragraph or save the passage to **Writing notes**. Move to another view, collect a contrary example and export the resulting draft as Markdown. The file works offline. Links to the full essays require internet access.

[View all six together](release/six-studies.png) · [Scholars’ Reading Desk](../release/workbench.html) · [Blind passage study](../blind/index.html)

## Which instrument fits the question?

| Study | What the reader can do | What could become a paper |
|---|---|---|
| Origins | Compare the catalog's date with the first occurrence of wording, an earlier same-sense use and a disputed witness on separate lanes. | Reconstruct the lineage of singularized succession before the joint paper, then ask what that paper adds to the already named model. [Earlier evidence](../origins/) |
| Changing neighbors | Compare two local concept graphs that keep each neighbor in the same position. Follow a directed predicate to its supporting works. | Test whether the imperative's relationship to the interrogative persists while its other conceptual neighbors change. [Base relations](../../../src/data/map/concept-links.jsonl) |
| Intellectual interlocutors | Select named writers or works, compare coded modes of engagement over time, and read the actual acts of citation or disagreement. | In what settings does Katz dispute Gans while retaining a premise he takes from him? What sort of evidence would establish a change of position? [Base references](../../../src/data/map/references.jsonl) |
| Returning passages | Align repeated wording in two works and inspect the paragraphs surrounding the match. | Explain why Katz reprints his own conclusion in the next *Anyown* essay. A common Lincoln quotation gives a contrasting case with a shared external source. [Echo miner](../echoes/) |
| Inside an essay | Trace paragraph order and the location of mapped concepts in two essays. Inspect what leads into or follows a tagged passage. | In *Declarative Imaginary*, “imperative exchange” first appears in paragraph 8 of 14. In *Originary FinTech* it opens the essay. What became presupposable between those two uses? |
| Rival readings | Compare what each interpretation explains, what would weaken it, and which passages let a reader decide. | Develop a claim about succession, the settlement of an obligation or the surviving force of an objection. State the competing mechanism and identify the witness that would decide between them. [Challenge records](../readings/) |

## What I would add to the site first

1. **Origins on the relevant concept pages.** The scholar arrives with an identifiable question, and the evidence can change the date from which a history is written. Include a visible unresolved category and the record's date precision.
2. **Returning passages on the relevant essay pages.** Show a two-text alignment when an actual parallel is available. A later edition could add scholar decisions distinguishing self-revision, common quotation and accidental formula. Limit counts to independent versions when estimating recurrence.
3. **Rival readings in an editorial casebook.** Give an interpretation a stable ID, a named author, a frozen source edition and a citable counter-reading. The [contribution intake](../contributions/) already checks exported evidence packets. Public submission and publication remain editorial design choices.

The local graphs and author comparisons work best in the desk, where filters, alternatives and citations can remain visible together. Passage anatomy belongs alongside a second text or a reading path. A reader opening an ordinary essay should still land in the essay.

## Three further experiments

- **A draft beside its tradition.** A writer selects a sentence in a draft and names the concept at stake. Two columns retrieve an earlier use that supports it and a use that would make the sentence too broad. Preserve rejected suggestions and keep drafts private by default. This calls for passage retrieval and independent evaluation of the selected counterexample. [Conceptual divergence analysis](https://link.springer.com/article/10.1007/s11192-026-05883-9)
- **A map of scholarly disagreement.** Two readers label the same fixed set of blinded usage pairs. Reveal the passages on which they disagree most and let them record why. The current [blind comparison](../blind/index.html) supplies 24 pairs and an export format. Small selected samples can show interpretive disagreements without supporting population estimates. [DURel](https://aclanthology.org/N18-2027/)
- **A two-author concordance.** Show Katz's formulation opposite a dated passage in a Gans work that Katz actually cites. Mark places where a scholar proposes agreement, appropriation or revision. This needs stable source editions for the background layer and separate fields for who is speaking and who is reporting a view. A name match does not establish influence.

## Scholarly precedents

Serendip connects corpus patterns, an intermediate group of documents and the passage itself. Poemage was developed with poets to use patterns as prompts for close reading. Both approaches help explain why every chart here ends in a quotation a writer can carry into another view. The LLooM workbench's explicit criteria for induced concepts informed the supporting and limiting examples in the editorial cards. [Serendip](https://graphics.cs.wisc.edu/Papers/2013/AKVG13/summary.pdf) · [Poemage](https://www.sci.utah.edu/~nmccurdy/Poemage/) · [LLooM](https://idl.cs.washington.edu/files/2024-LLooM-CHI.pdf)

## Rebuild

Run `python3 research/scholar-workbench/visuals/build_gallery.py --output /tmp/visual-studies.html` from the repository root. The six self-contained panels are in `panels/`. The assembler embeds compressed copies in one offline file. The [research workflow](../../../.github/workflows/scholar-visual-studies.yml) exercises a real source interaction in each view at phone and desktop sizes, verifies saving, reload and export, and captures the illustrated overview. Direct source URLs carry the archive paragraph numbering. The notes file is a reader's draft and is independent of the map.
