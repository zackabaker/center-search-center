import Link from 'next/link';
import meta from '@/data/post-meta.json';
import { archiveMap, yearOf } from '@/lib/archive-map';
import ArchiveScatter, { type Pt } from './ArchiveScatter';
import { EYEBROW, H2, NOTE } from './ui';

// /map — the archive map's front page: the whole archive as points (view 4),
// then the concepts and texts read into it so far, as plain lists.

const META = meta as Record<string, { title: string; date?: string | null }>;

export default function MapIndex() {
  const map = archiveMap();
  const points: Pt[] = Object.entries(map.positions).map(([s, [x, yy]]) => ({
    s, x, yy, t: map.texts.get(s)?.title ?? META[s]?.title ?? s, d: map.texts.get(s)?.date ?? META[s]?.date ?? '',
    y: (() => { const y = yearOf(map.texts.get(s)?.date ?? META[s]?.date ?? undefined); return y === null ? null : Math.floor(y); })(),
    read: map.texts.has(s),
  }));
  const years = points.map((p) => p.y).filter((y): y is number => y !== null);
  const y0 = Math.min(...years), y1 = Math.max(...years);

  const byConcept = new Map<string, Set<string>>();
  for (const m of map.mentions) (byConcept.get(m.conceptId) ?? byConcept.set(m.conceptId, new Set()).get(m.conceptId)!).add(m.slug);
  const isRef = (k: string) => k === 'person' || k === 'work';
  const concepts = [...map.concepts.values()]
    .filter((c) => !isRef(c.kind) && c.shown !== false)
    .map((c) => ({ c, n: byConcept.get(c.id)?.size ?? 0 }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n || a.c.name.localeCompare(b.c.name));
  const people = [...map.concepts.values()].filter((c) => isRef(c.kind) && c.shown !== false)
    .sort((a, b) => (b.texts ?? 0) - (a.texts ?? 0) || a.name.localeCompare(b.name));
  const hidden = [...map.concepts.values()].filter((c) => c.shown === false).length;
  const texts = [...map.texts.values()];
  const linksBySlug = new Map<string, number>();
  for (const l of map.textLinks) for (const k of [l.from, l.to]) linksBySlug.set(k, (linksBySlug.get(k) ?? 0) + 1);
  const linkCount = (slug: string) => linksBySlug.get(slug) ?? 0;

  return (
    <>
      <p className={EYEBROW}>Archive map</p>
      <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-bold leading-tight text-gray-900 dark:text-white">The archive, mapped</h1>
      <p className={NOTE + ' mt-2 max-w-2xl'}>
        {points.length} texts by Adam Katz, placed by meaning. {texts.length} have been read into the map:
        {' '}{concepts.length} concepts, {people.length} writers and works, {map.mentions.length.toLocaleString('en-US')} places a text works on a concept,
        {' '}{map.textLinks.length} places a text names another, {map.conceptLinks.length.toLocaleString('en-US')} sentences relating two concepts,
        {' '}{map.references.length.toLocaleString('en-US')} places a text takes up another writer. Every one carries its sentence.
      </p>

      <p className="mt-4">
        <a href="/map/orbit" className="text-[var(--accent)] underline underline-offset-4">Explore the corpus in motion</a>
      </p>
      <p className="mt-4">
        <a href="/map/workbench" className="text-[var(--accent)] underline underline-offset-4">Open the scholar workbench</a>
      </p>

      <div className="mt-8">
        <ArchiveScatter
          points={points} y0={y0} y1={y1}
          concepts={concepts.filter((x) => x.n >= 2).map(({ c }) => ({ id: c.id, name: c.name, slugs: [...(byConcept.get(c.id) ?? [])] }))}
        />
      </div>

      <h2 className={H2}>Concepts</h2>
      <p className={NOTE}>By the number of texts that work on each. Terms not on the site before are marked new. {hidden.toLocaleString('en-US')} more, found in one text only, are kept in the database and not listed.</p>
      <ul className="mt-3 columns-1 sm:columns-3 gap-8 border-t border-gray-900 dark:border-gray-200 pt-3">
        {concepts.map(({ c, n }) => (
          <li key={c.id} className="break-inside-avoid py-1 flex items-baseline gap-2">
            <Link href={`/map/concept/${c.id}`} prefetch={false} className="font-serif text-lg text-gray-900 dark:text-gray-100 hover:text-[var(--accent)]">{c.name}</Link>
            <span className="text-xs tabular-nums text-gray-500 dark:text-gray-400">{n}</span>
            {c.proposed && <span className="text-[0.65rem] uppercase tracking-wider text-[var(--accent)]">new</span>}
          </li>
        ))}
      </ul>

      <h2 className={H2}>Writers and works</h2>
      <p className={NOTE}>Whom the texts build on, argue with and discuss.</p>
      <ul className="mt-3 columns-1 sm:columns-3 gap-8 border-t border-gray-900 dark:border-gray-200 pt-3">
        {people.map((c) => (
          <li key={c.id} className="break-inside-avoid py-1 flex items-baseline gap-2">
            <Link href={`/map/concept/${c.id}`} prefetch={false} className={`font-serif text-lg text-gray-900 dark:text-gray-100 hover:text-[var(--accent)] ${c.kind === 'work' ? 'italic' : ''}`}>{c.name}</Link>
            <span className="text-xs tabular-nums text-gray-500 dark:text-gray-400">{c.texts}</span>
          </li>
        ))}
      </ul>

      <h2 className={H2}>Texts</h2>
      <ol className="mt-3 border-t border-gray-900 dark:border-gray-200">
        {texts.map((t) => (
          <li key={t.slug} className="py-2 border-b border-gray-200 dark:border-gray-700 flex flex-wrap items-baseline gap-x-3">
            <span className="w-24 shrink-0 text-xs tabular-nums text-gray-500 dark:text-gray-400">{t.date || 'undated'}</span>
            <Link href={`/map/text/${t.slug}`} prefetch={false} className="font-serif text-lg text-gray-900 dark:text-gray-100 hover:text-[var(--accent)]">{t.title}</Link>
            {linkCount(t.slug) > 0 && <span className="text-xs text-gray-500 dark:text-gray-400">{linkCount(t.slug)} links to other texts</span>}
          </li>
        ))}
      </ol>
    </>
  );
}
