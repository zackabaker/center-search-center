import Link from 'next/link';
import { notFound } from 'next/navigation';
import { threads, hubs, indexed } from '@/lib/threads';
import { passageHref } from '@/lib/archive-map';
import { Timeline } from '../Timeline';
import { Orbit } from '../Explore';
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const t = threads().byId.get(id);
  if (!t) return {};
  return {
    title: `${t.name} in ${t.n} texts | Corpus`,
    description: t.rows[0].sentence.slice(0, 160),
    alternates: { canonical: `https://center.study/corpus/${id}` },
    robots: { index: indexed(id), follow: true },
  };
}
export default async function ThreadPage({ params }: Props) {
  const { id } = await params;
  const { byId, relations, posts } = threads();
  const t = byId.get(id);
  if (!t) notFound();
  const links = relations.filter((r) => r.a === id || r.b === id);
  const years = [...new Set(t.rows.map((r) => r.year))];
  const def = t.rows.findIndex((r) => r.role === 'defines');
  const last = t.rows.findLastIndex((r) => r.year !== 'Undated');
  const graph = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: t.name,
    hasPart: t.rows.map((r) => ({
      '@type': 'Quotation',
      text: r.sentence,
      isPartOf: { '@type': 'CreativeWork', name: r.title, url: `https://center.study/post/${r.slug}` },
    })),
  };
  return (
    <main className="max-w-4xl w-full mx-auto px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, '\\u003c') }}
      />
      <div className="flex flex-wrap justify-between gap-3 text-sm text-[var(--accent)] underline">
        <Link prefetch={false} href="/corpus">← All threads</Link>
        <Link prefetch={false} href="/corpus#index">Find another concept</Link>
      </div>
      <h1 className="font-serif text-4xl sm:text-5xl mt-6">{t.name}</h1>
      <Timeline thread={t} />
      <nav className="flex gap-x-5 gap-y-2 flex-wrap text-sm underline text-[var(--accent)]">
        {last >= 0 && <a href="#p0">Earliest mapped passage</a>}
        {def >= 0 && <a href={`#p${def}`}>Definition</a>}
        {last > 0 && <a href={`#p${last}`}>Latest dated passage</a>}
        {links.length > 0 && <a href="#connections">Connections ({links.length})</a>}
        {hubs.has(id) && <a href={`/concepts/${id}`}>Concept guide</a>}
      </nav>
      <Orbit name={t.name} />
      <p className="text-sm max-w-2xl text-[var(--ink-2)]">
        Dates refer to the mapped texts. A passage marked “coins” may have an earlier precedent. The words are
        verbatim. The roles and links are AI-assisted classifications.
      </p>
      {links.length > 0 && (
        <section id="connections" className="scroll-mt-20 mt-5 border-y border-[var(--hairline)] py-3">
          <h2 className="font-semibold text-sm">Connections in the texts</h2>
          <div className="flex flex-wrap gap-x-4 gap-y-2 mt-2">
            {[...new Set(links.map((l) => (l.a === id ? l.b : l.a)))].slice(0, 6).map((k) => (
              <a href={`/corpus/${k}`} className="underline text-sm" key={k}>
                {byId.get(k)!.name}
              </a>
            ))}
          </div>
          <details>
            <summary className="mt-3 cursor-pointer text-sm">Read the evidence ({links.length})</summary>
            {links.map((r, i) => (
              <div key={i} className="py-4 max-w-2xl">
                <a className="underline" href={`/corpus/${r.a}`}>
                  {byId.get(r.a)!.name}
                </a>{' '}
                {r.kind}{' '}
                <a className="underline" href={`/corpus/${r.b}`}>
                  {byId.get(r.b)!.name}
                </a>
                <blockquote className="font-serif my-2 text-lg">{r.sentence}</blockquote>
                <a className="underline text-sm" href={passageHref(r.slug, r.sentence)}>
                  {posts.get(r.slug)?.title} ↗
                </a>
              </div>
            ))}
          </details>
        </section>
      )}
      {years.map((y) => (
        <section key={y} className="mt-7 border-t border-[var(--hairline)] scroll-mt-20" id={`y${y}`}>
          <h2 className="flex justify-between items-baseline mt-3">
            <span className="font-serif text-2xl">{y}</span>
            <a href="#" className="text-sm underline">
              Timeline ↑
            </a>
          </h2>
          {t.rows.map(
            (p, i) =>
              p.year === y && (
                <div id={`p${i}`} key={i} className="my-5 max-w-2xl scroll-mt-20 target:border-l-2 target:pl-4">
                  <div className="text-sm text-[var(--ink-2)]">
                    {p.date} · {p.role}
                    {p.author && ` · ${p.author}`}
                  </div>
                  <blockquote className="font-serif text-xl my-2 leading-relaxed">{p.sentence}</blockquote>
                  <a className="underline text-[var(--accent)]" href={passageHref(p.slug, p.sentence)}>
                    {p.title} ↗
                  </a>
                </div>
              ),
          )}
        </section>
      ))}
      <Link prefetch={false} className="underline" href="/corpus">
        ← All threads
      </Link>
    </main>
  );
}
