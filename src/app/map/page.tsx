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
  const concepts = [...map.concepts.values()]
    .map((c) => ({ c, n: byConcept.get(c.id)?.size ?? 0 }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n || a.c.name.localeCompare(b.c.name));
  const texts = [...map.texts.values()];
  const linkCount = (slug: string) => map.textLinks.filter((l) => l.from === slug || l.to === slug).length;

  return (
    <>
      <p className={EYEBROW}>Archive map · trial</p>
      <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-bold leading-tight text-gray-900 dark:text-white">The archive, mapped</h1>
      <p className={NOTE + ' mt-2 max-w-2xl'}>
        {points.length} texts by Adam Katz, placed by meaning. {texts.length} of them have been read into the map so far:
        {' '}{concepts.length} concepts, {map.mentions.length} places a text works on a concept, {map.textLinks.length} places a text names another,
        {' '}{map.conceptLinks.length} sentences relating two concepts. Every one carries its sentence.
      </p>

      <div className="mt-8">
        <ArchiveScatter
          points={points} y0={y0} y1={y1}
          concepts={concepts.filter((x) => x.n >= 2).map(({ c }) => ({ id: c.id, name: c.name, slugs: [...(byConcept.get(c.id) ?? [])] }))}
        />
      </div>

      <h2 className={H2}>Concepts</h2>
      <p className={NOTE}>By the number of texts that work on each. Terms first proposed by the readers are marked new.</p>
      <ul className="mt-3 columns-1 sm:columns-2 gap-10 border-t border-gray-900 dark:border-gray-200 pt-3">
        {concepts.map(({ c, n }) => (
          <li key={c.id} className="break-inside-avoid py-1 flex items-baseline gap-2">
            <Link href={`/map/concept/${c.id}`} prefetch={false} className="font-serif text-lg text-gray-900 dark:text-gray-100 hover:text-[var(--accent)]">{c.name}</Link>
            <span className="text-xs tabular-nums text-gray-500 dark:text-gray-400">{n}</span>
            {c.proposed && <span className="text-[0.65rem] uppercase tracking-wider text-[var(--accent)]">new</span>}
          </li>
        ))}
      </ul>

      <h2 className={H2}>Texts read so far</h2>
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
