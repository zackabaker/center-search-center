import Link from 'next/link';
import { notFound } from 'next/navigation';
import { archiveMap, yearOf, type TextLink } from '@/lib/archive-map';
import related from '@/data/related.json';
import meta from '@/data/post-meta.json';
import { EYEBROW, H2, NOTE, Sentence } from '../../ui';

// One text in its place (view 2): what it draws on, what later draws on it,
// each with the sentence that says so; then the concepts it works on.

const META = meta as Record<string, { title: string; date?: string | null; source?: string }>;
const CORE = new Set(['substack', 'gablog', 'pdf', 'book']);

function Col({ links, side, title, date, href }: { links: TextLink[]; side: 'from' | 'to'; title: (s: string) => string; date: (s: string) => string; href: (s: string) => string }) {
  return (
    <ul className="space-y-5">
      {links.map((l, i) => {
        const other = side === 'to' ? l.to : l.from;
        return (
          <li key={i}>
            <p className={EYEBROW}>{side === 'to' ? l.kind : `${l.kind} this text`}{l.how === 'explicit' ? ' · named' : ''}</p>
            <Link href={href(other)} prefetch={false} className="font-serif text-lg font-semibold leading-snug text-gray-900 dark:text-gray-100 hover:text-[var(--accent)]">{title(other)}</Link>
            <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">{date(other)}</span>
            <Sentence slug={l.from} sentence={l.sentence} />
          </li>
        );
      })}
    </ul>
  );
}

export default async function TextMapPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const map = archiveMap();
  const t = map.texts.get(slug);
  if (!t) notFound();
  const title = (s: string) => map.texts.get(s)?.title ?? META[s]?.title ?? s;
  const date = (s: string) => map.texts.get(s)?.date ?? META[s]?.date ?? '';
  const href = (s: string) => (map.texts.has(s) ? `/map/text/${s}` : `/post/${s}`);

  const out = map.textLinks.filter((l) => l.from === slug);
  const inn = map.textLinks.filter((l) => l.to === slug);
  const mentions = map.mentions.filter((m) => m.slug === slug);
  const refs = map.references.filter((r) => r.slug === slug);
  const linked = new Set([...out.map((l) => l.to), ...inn.map((l) => l.from)]);
  const near = ((related as Record<string, { slug: string; score: number }[]>)[slug] ?? [])
    .filter((r) => !linked.has(r.slug) && CORE.has(META[r.slug]?.source ?? '')).slice(0, 6);
  const mineY = yearOf(t.date);

  return (
    <>
      <Link href="/map" className={EYEBROW + ' hover:text-[var(--accent)]'}>Archive map · text</Link>
      <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-bold leading-tight text-gray-900 dark:text-white">{t.title}</h1>
      <p className={NOTE + ' mt-2'}>
        {t.date || 'undated'} · <Link href={`/post/${slug}`} prefetch={false} className="underline hover:text-[var(--accent)]">read the text</Link>
      </p>

      <div className="mt-8 grid gap-10 sm:grid-cols-2 border-t border-gray-900 dark:border-gray-200 pt-6">
        <section>
          <h2 className="font-serif text-xl font-semibold text-gray-900 dark:text-white">← Draws on</h2>
          <p className={NOTE + ' mb-4'}>Earlier texts this one names or follows from.</p>
          {out.length ? <Col links={out} side="to" title={title} date={date} href={href} /> : <p className={NOTE}>It names no other text in the archive.</p>}
        </section>
        <section>
          <h2 className="font-serif text-xl font-semibold text-gray-900 dark:text-white">Drawn on by →</h2>
          <p className={NOTE + ' mb-4'}>Later texts that name or follow from this one.</p>
          {inn.length ? <Col links={inn} side="from" title={title} date={date} href={href} /> : <p className={NOTE}>No text read so far names it.</p>}
        </section>
      </div>

      <h2 className={H2}>Concepts it works on</h2>
      <ul className="mt-3 border-t border-gray-900 dark:border-gray-200">
        {mentions.map((m, i) => (
          <li key={i} className="py-4 border-b border-gray-200 dark:border-gray-700">
            <p className="flex flex-wrap items-baseline gap-x-3">
              <Link href={`/map/concept/${m.conceptId}`} prefetch={false} className="font-serif text-lg font-semibold text-gray-900 dark:text-gray-100 hover:text-[var(--accent)]">
                {map.concepts.get(m.conceptId)?.name ?? m.conceptId}
              </Link>
              <span className={EYEBROW}>{m.role}</span>
            </p>
            <Sentence slug={slug} sentence={m.sentence} />
          </li>
        ))}
      </ul>

      {refs.length > 0 && (
        <>
          <h2 className={H2}>Writers and works it takes up</h2>
          <ul className="mt-3 border-t border-gray-900 dark:border-gray-200">
            {refs.map((r, i) => (
              <li key={i} className="py-4 border-b border-gray-200 dark:border-gray-700">
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <Link href={`/map/concept/${r.refId}`} prefetch={false} className="font-serif text-lg font-semibold text-gray-900 dark:text-gray-100 hover:text-[var(--accent)]">
                    {map.concepts.get(r.refId)?.name ?? r.refId}
                  </Link>
                  <span className={EYEBROW}>{r.stance}</span>
                </p>
                <Sentence slug={slug} sentence={r.sentence} />
              </li>
            ))}
          </ul>
        </>
      )}

      {near.length > 0 && (
        <>
          <h2 className={H2}>Near it in meaning</h2>
          <p className={NOTE}>Found by similarity only. No sentence in either text names the other.</p>
          <ul className="mt-3 space-y-1.5 border-l border-dashed border-gray-400 dark:border-gray-600 pl-4 opacity-80">
            {near.map((r) => {
              const y = yearOf(date(r.slug));
              return (
                <li key={r.slug} className="text-sm">
                  <Link href={href(r.slug)} prefetch={false} className="font-serif text-base text-gray-800 dark:text-gray-200 hover:text-[var(--accent)]">{title(r.slug)}</Link>
                  <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                    {date(r.slug)}{y !== null && mineY !== null ? (y < mineY ? ' · earlier' : y > mineY ? ' · later' : '') : ''}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}
