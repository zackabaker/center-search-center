/**
 * The tutor's concept dossiers: for every concept the site defines (the
 * glossary terms and the concept pages, src/data/term-defs.json), every
 * concept and idiom the archive map shows (src/data/map/concepts.jsonl) and
 * any term listed in tutor/concepts-extra.json, the paragraphs of the archive that treat it, ranked, and the concepts nearest
 * to it. Written to tutor/dossiers.json, which src/lib/tutor/turn.ts reads to
 * choose what the tutor is handed with a question.
 *
 *   npx tsx scripts/build-tutor-dossiers.ts
 *
 * No model is asked anything: a dossier is the fused result of searching the
 * archive for the concept's name, its defining sentence and its glossary
 * passages. Needs tutor/index (scripts/build-tutor-index.ts) to exist. Run it
 * again when concepts are added or the archive has grown a good deal; a
 * paragraph that has since moved is simply skipped at question time.
 */
import fs from 'fs';
import path from 'path';
import { embedQuery } from '../src/lib/embed';
import { dot } from '../src/lib/vecmath';
import { tutorRetrieve } from '../src/lib/tutor/retrieve';

type Def = { t: string; q?: string };
type Gloss = { slug: string; definition?: { quote: string }; passages?: { quote: string }[]; related?: string[] };
type MapConcept = { id: string; name: string; spellings: string[]; kind: string; shown: boolean; texts: number; firstUse?: { sentence?: string } };
type Extra = { term: string; also?: string[] };

const PER_DOSSIER = 80; // paragraphs kept for a core concept
const PER_EXTRA = 50; // and for the rest
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

async function main() {
  const read = (f: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), f), 'utf-8'));
  const defs: Record<string, Def> = read('src/data/term-defs.json');
  const gloss = new Map((read('tutor/glossary.json') as Gloss[]).map((g) => [g.slug, g]));

  // What gets a dossier, in order; a later source never replaces an earlier one.
  //  1. the site's defined concepts (glossary terms and concept pages): the core;
  //  2. every concept and idiom the archive map shows (found in two texts or more);
  //  3. tutor/concepts-extra.json: terms readers ask about that neither has.
  type Want = { slug: string; term: string; also: string[]; probe: string; core: boolean; texts: number; g?: Gloss };
  const want: Want[] = [];
  const seen = new Set<string>();
  const take = (w: Want) => {
    const names = [w.term, ...w.also].map(norm).filter(Boolean);
    if (names.some((n) => seen.has(n))) return;
    names.forEach((n) => seen.add(n));
    want.push(w);
  };
  for (const [id, d] of Object.entries(defs)) {
    const slug = id.slice(2); // "c:succession", "g:abstraction"
    const g = gloss.get(slug);
    take({ slug, term: d.t, also: [], probe: `${d.t}. ${d.q ?? g?.definition?.quote ?? ''}`, core: true, texts: 99, g });
  }
  const merged = new Set(Object.keys(read('src/data/map/merges.json') as Record<string, string>));
  const mapFile = path.join(process.cwd(), 'src', 'data', 'map', 'concepts.jsonl');
  for (const line of fs.readFileSync(mapFile, 'utf-8').split('\n')) {
    if (!line.trim()) continue;
    const c: MapConcept = JSON.parse(line);
    if ((c.kind !== 'concept' && c.kind !== 'idiom') || !c.shown || merged.has(c.id)) continue;
    take({ slug: c.id, term: c.name, also: c.spellings ?? [], probe: `${[c.name, ...(c.spellings ?? [])].join(', ')}. ${c.firstUse?.sentence ?? ''}`, core: false, texts: c.texts });
  }
  const extraFile = path.join(process.cwd(), 'tutor', 'concepts-extra.json');
  for (const e of (fs.existsSync(extraFile) ? read('tutor/concepts-extra.json') : []) as Extra[]) {
    take({ slug: norm(e.term).replace(/ /g, '-'), term: e.term, also: e.also ?? [], probe: [e.term, ...(e.also ?? [])].join(', '), core: false, texts: 2 });
  }

  const built: { slug: string; term: string; also: string[]; core: boolean; texts: number; related: string[]; vec: Float32Array; passages: string[] }[] = [];
  for (const w of want) {
    const vec = await embedQuery(w.probe);
    if (!vec) throw new Error('The embedding model did not load; dossiers need it.');
    const lists = [
      tutorRetrieve(w.probe, vec, { limit: 60, perText: 6 }),
      tutorRetrieve(w.term, await embedQuery(w.term), { limit: 40, perText: 4 }),
    ];
    for (const p of w.g?.passages ?? []) lists.push(tutorRetrieve(p.quote, await embedQuery(p.quote), { limit: 15, perText: 4 }));
    const fused = new Map<string, number>();
    for (const list of lists) list.forEach((h, i) => fused.set(h.key, (fused.get(h.key) ?? 0) + 1 / (20 + i)));
    const passages = [...fused.entries()].sort((a, b) => b[1] - a[1]).slice(0, w.core ? PER_DOSSIER : PER_EXTRA).map(([key]) => key);
    built.push({ slug: w.slug, term: w.term, also: w.also, core: w.core, texts: w.texts, related: w.g?.related ?? [], vec, passages });
    if (built.length % 20 === 0) process.stdout.write(`\r${built.length} of ${want.length} concepts`);
  }

  const bySlugOfTerm = new Map(built.map((b) => [norm(b.term), b.slug]));
  const out = built.map((a) => ({
    slug: a.slug,
    term: a.term,
    ...(a.also.length ? { also: a.also } : {}),
    core: a.core,
    texts: a.texts,
    // Neighbours: the three nearest concepts by meaning, then the glossary's own "related".
    near: [
      ...built.filter((b) => b !== a).map((b) => [b.slug, dot(a.vec, b.vec)] as const).sort((x, y) => y[1] - x[1]).slice(0, 3).map((x) => x[0]),
      ...a.related.map((t) => bySlugOfTerm.get(norm(t))).filter((s): s is string => !!s),
    ].filter((s, i, all) => all.indexOf(s) === i),
    vec: Array.from(a.vec, (x) => Math.round(x * 1e3) / 1e3),
    passages: a.passages,
  }));
  const file = path.join(process.cwd(), 'tutor', 'dossiers.json');
  fs.writeFileSync(file, JSON.stringify(out) + '\n');
  const distinct = new Set(out.flatMap((d) => d.passages)).size;
  console.log(`\n${out.length} dossiers, ${distinct} distinct paragraphs, ${(fs.statSync(file).size / 1e6).toFixed(1)} MB → tutor/dossiers.json`);
}
main();
