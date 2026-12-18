/**
 * The tutor's concept dossiers: for every concept the site defines (the
 * glossary terms and the concept pages, src/data/term-defs.json), the
 * paragraphs of the archive that treat it, ranked, and the concepts nearest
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

const PER_DOSSIER = 80;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

async function main() {
  const read = (f: string) => JSON.parse(fs.readFileSync(path.join(process.cwd(), f), 'utf-8'));
  const defs: Record<string, Def> = read('src/data/term-defs.json');
  const gloss = new Map((read('tutor/glossary.json') as Gloss[]).map((g) => [g.slug, g]));

  const seen = new Set<string>();
  const built: { slug: string; term: string; related: string[]; vec: Float32Array; passages: string[] }[] = [];
  for (const [id, d] of Object.entries(defs)) {
    const slug = id.slice(2); // "c:succession", "g:abstraction"
    if (seen.has(norm(d.t))) continue;
    seen.add(norm(d.t));
    const g = gloss.get(slug);
    const probe = `${d.t}. ${d.q ?? g?.definition?.quote ?? ''}`;
    const vec = await embedQuery(probe);
    if (!vec) throw new Error('The embedding model did not load; dossiers need it.');
    const lists = [
      tutorRetrieve(probe, vec, { limit: 60, perText: 6 }),
      tutorRetrieve(d.t, await embedQuery(d.t), { limit: 40, perText: 4 }),
    ];
    for (const p of g?.passages ?? []) lists.push(tutorRetrieve(p.quote, await embedQuery(p.quote), { limit: 15, perText: 4 }));
    const fused = new Map<string, number>();
    for (const list of lists) list.forEach((h, i) => fused.set(h.key, (fused.get(h.key) ?? 0) + 1 / (20 + i)));
    const passages = [...fused.entries()].sort((a, b) => b[1] - a[1]).slice(0, PER_DOSSIER).map(([key]) => key);
    built.push({ slug, term: d.t, related: g?.related ?? [], vec, passages });
    process.stdout.write(`\r${built.length} concepts`);
  }

  const bySlugOfTerm = new Map(built.map((b) => [norm(b.term), b.slug]));
  const out = built.map((a) => ({
    slug: a.slug,
    term: a.term,
    // Neighbours: the three nearest concepts by meaning, then the glossary's own "related".
    near: [
      ...built.filter((b) => b !== a).map((b) => [b.slug, dot(a.vec, b.vec)] as const).sort((x, y) => y[1] - x[1]).slice(0, 3).map((x) => x[0]),
      ...a.related.map((t) => bySlugOfTerm.get(norm(t))).filter((s): s is string => !!s),
    ].filter((s, i, all) => all.indexOf(s) === i),
    vec: Array.from(a.vec, (x) => Math.round(x * 1e4) / 1e4),
    passages: a.passages,
  }));
  const file = path.join(process.cwd(), 'tutor', 'dossiers.json');
  fs.writeFileSync(file, JSON.stringify(out) + '\n');
  const distinct = new Set(out.flatMap((d) => d.passages)).size;
  console.log(`\n${out.length} dossiers, ${distinct} distinct paragraphs, ${(fs.statSync(file).size / 1e6).toFixed(1)} MB → tutor/dossiers.json`);
}
main();
