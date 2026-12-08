# Prompt: the Center Study archive map

Paste everything below the line into a new Claude Code session opened in
`center-search-center`, with "use a workflow" so it may fan out agents.

---

## What I want

Build a database of how the Center Study texts and concepts relate to each
other, and the pages that let a reader see it. The database must be built once
over the whole archive and then kept current: when a new post arrives, only
that post is read and the database grows by it.

The point is a reader's instrument, not a picture of a network. A reader
should be able to answer four questions:

1. Where does this concept come from? (first use, the text that defines it,
   how its use changes over the years)
2. What does this text draw on, and what later texts draw on it?
3. Which concepts are worked out together, and in which texts?
4. Where should I go next from here?

## The archive (what is there today)

- `src/data/posts-cache.json`: 2,074 texts, about 5 million words. Fields:
  `slug, title, content, date, source`.
- Sources: `substack` 181, `gablog` 464, `pdf` 40, `book` 23 (Adam Katz /
  Dennis Bouvard: the core); `chronicle` 870, `ap` 215 (Eric Gans and
  Anthropoetics: the background); `twitter` 173, `reddit` 108.
- Concepts already named on the site: 41 concept pages
  (`src/data/guide/concept-glossary.json`, each with a verbatim defining
  quote), 134 glossary terms (`src/data/guide/glossary.ts`), about 40 topics
  (`src/lib/search-topics.ts`).
- Similarity already computed: `src/data/related.json` (nearest texts per
  text) and the passage embeddings in `vectors/`.
- New posts arrive through `scripts/fetch-new-posts.ts` at build time.

Read `AGENTS.md` first. Read `scratchpad`-free: do not depend on any file
outside the repo.

## Rules that are not negotiable

- **Verbatim evidence for every relation.** No link between two things exists
  in the database unless it carries at least one sentence copied exactly from
  a text, with the slug it came from. Check this in code (exact substring of
  the whitespace-collapsed `content`), never by asking a model. A relation
  whose sentence fails the check is dropped, not repaired by paraphrase.
- **Nothing written for the reader by a model.** Pages show titles, dates,
  concept names and quoted sentences. No summaries, no "this essay argues".
  Relation labels come from a short fixed list (below), in plain words.
- **Public archive only.** Nothing from private correspondence, sealed
  records, or any other project.
- **Two layers, kept apart.** Katz/Bouvard texts are the map. Gans and
  Anthropoetics are a background layer that can be switched on (they are what
  the core texts cite). Tweets and Reddit threads are left out of the first
  build.
- **Every record says how it was made**: `explicit` (the text links to or
  names the other text), `stated` (a sentence in the text states the
  relation), or `computed` (embedding similarity only). Computed relations are
  never drawn the same way as the other two, and can be hidden.
- **The owner can strike anything.** Reuse the keep/drop pattern from topics
  (`src/lib/topic-decisions.ts`, `TopicVerdict`): a ✓/✗ on concepts and on
  relations, stored in KV, honoured on rebuild.
- No new paid service and no new API key without asking first. Commit by
  explicit path only; never `git add -A`; never commit `package.json`,
  `src/data/ga_context.txt`, `training/` or `.digest/`.

## The database

Flat files in the repo under `src/data/map/`, one JSON Lines file per table,
so a build never needs a server and a diff shows exactly what a new post
added.

- `texts.jsonl`: `slug, title, date, source, layer, contentHash`.
  `contentHash` is how the updater knows a text is new or was edited.
- `concepts.jsonl`: `id, name, spellings[], kind` (`concept` | `idiom` |
  `person` | `work`), `firstUse {slug, date, sentence}`,
  `definition {slug, sentence}` where the text itself defines it.
  Seed from the existing concept pages, glossary and topics; agents may
  propose new ones (coined idioms especially), each with its first-use
  sentence.
- `mentions.jsonl`: `conceptId, slug, role, sentence`. `role` is one of:
  `coins`, `defines`, `works out`, `applies`, `revises`, `sets aside`,
  `mentions`. Only the first six are kept in the visible map.
- `text-links.jsonl`: `from, to, how, kind, sentence`. `kind` is one of:
  `continues`, `returns to`, `revises`, `answers`, `cites`.
- `concept-links.jsonl`: `a, b, kind, slug, sentence`. `kind` is one of:
  `is a kind of`, `is the same as`, `follows from`, `is opposed to`,
  `replaces`, `is used with`.
- `positions.json`: a 2-D position for every text and concept, computed from
  the existing embeddings by a fixed, seeded method so the map does not
  reshuffle when one post is added.
- `runs.jsonl`: one line per build or update: date, texts read, records
  added, records dropped by the verbatim check.

## The agents

Scout first, in the main session: count texts per layer, load the seed
concept list, and decide the batches. Then run a workflow.

1. **Readers** (one per batch of about 15 texts, core layer first,
   chronological so later texts can refer back). Each reader gets the seed
   concept list and the titles and dates of every text. For each text it
   returns, by schema: concepts worked on with role and sentence; other texts
   named or linked with kind and sentence; pairs of concepts related in a
   sentence; new coinages with the sentence of first use. It is told that an
   empty answer is better than a guess.
2. **The check** (code, not an agent): exact-substring test on every
   sentence; resolve every named text to a slug or drop the link.
3. **Reconcilers** (a few agents over the proposed new concepts): merge
   spellings and variants, attach each to an existing concept where it is the
   same thing, find the true first use by searching the corpus by date.
4. **Skeptics** (a sample of relations per kind, each read against the full
   text by an agent told to refute it): if a kind of relation fails more than
   one time in ten, tighten the reader's instruction and rerun that kind.
5. **Gap pass**: which texts have no relations, which concepts have fewer
   than three texts, which decades are thin. That list is the next round, and
   whatever is left uncovered is written into `runs.jsonl`, not hidden.

Then the background layer (Gans) with the same steps, recording only what the
core texts cite or answer.

Before the full run, do a trial on 60 texts spread across the years, show me
the records and one page of each view, and wait for my word.

## Keeping it current

`scripts/update-map.ts`: compare `contentHash` for every text against
`texts.jsonl`; for each new or changed text run one reader, the check, and
re-place it on the map; append to `runs.jsonl`. Propose how this should be
triggered (a scheduled task on my machine like the tweet sync, or a GitHub
Action) and what each costs per post, and ask me before wiring it.

## The pages

Study these before designing, and take the named lesson from each:

- **Deniz Cem Önduygu, "The History of Philosophy"**: the unit is a sentence,
  and the lines between sentences mean agree or disagree. Our lines join
  quoted sentences and say what kind of relation it is.
- **Six Degrees of Francis Bacon**: inferred links and human-confirmed links
  are drawn differently, and the reader can filter by confidence. Ours:
  `explicit` and `stated` solid, `computed` faint and off by default.
- **The map of Luhmann's Zettelkasten, and the complaints about Obsidian's
  graph view**: a whole-archive graph is a hairball nobody can read; chains
  of thought are what matter. Ours: the main views are local (one concept,
  one text, one chain), never the whole graph at once.
- **Tractatus tree visualisations, and the criticism of them**: do not force
  a tree onto a text that is not one. No invented hierarchy of concepts.
- **Stefanie Posavec, "Writing Without Words" and "(En)tangled Word Bank"**:
  the drawing takes its shape from the text itself, and shows one work
  changing across editions. Ours: a concept's use drawn across the years.
- **Franco Moretti, "Graphs, Maps, Trees"**: choose the abstraction by the
  question. Ours: a different view for each of the four questions above.
- **Cornell's Mnemosyne Atlas site**: the panels are hard to read cold, so
  scholars wrote guided pathways through them. Ours: the reading paths and
  topics that already exist become routes across the map.
- **Viral Texts**: tracking a passage as it is reprinted. Ours: tracking an
  idiom ("before and after are the same", and the like) as it recurs.

Views to build, in this order:

1. **A concept over time.** One concept: a line of years with every text that
   works on it, marked by role, the first use and the definition called out,
   the quoted sentence shown on hover or tap. Goes on each concept page.
2. **A text in its place.** One text: what it draws on to the left, what
   draws on it to the right, each with its sentence. Goes on each post page,
   replacing or sitting beside "related".
3. **Concepts worked out together.** One concept in the middle, the concepts
   it is related to around it, one step only, the relation named on the line
   and the sentence underneath. Click a neighbour to make it the middle.
4. **The whole archive.** Every text as a point, placed by meaning, coloured
   by year, with a time slider and a concept filter. A way in, linked from
   `/topics` and the archive, not the main event.

Match the site's reading-room design (tokens in `globals.css`, Source Serif 4
and Archivo, Prussian accent). Every view must work on a phone and must have
a plain list underneath that says the same thing in text, for readers and for
search engines.

## What to give me at the end

The trial records and screenshots, then after the full run: counts per table,
the share of relations dropped by the check, the list from the gap pass, the
cost, and the pages live behind the owner cookie for my ✓/✗ before anything
is linked from the public nav.
