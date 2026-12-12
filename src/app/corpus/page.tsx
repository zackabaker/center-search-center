import Link from 'next/link';
import type { Metadata } from 'next';
import { featured, threads } from '@/lib/threads';
import { passageHref } from '@/lib/archive-map';
import { FindThread, Orbit } from './Explore';
import { Timeline } from './Timeline';

export const metadata: Metadata = {
  title: 'Corpus | Concepts through time',
  description:
    'Trace concepts and idioms in Adam Katz and Dennis Bouvard’s writing through dated passages, citations and an interactive 3D map.',
  alternates: { canonical: 'https://center.study/corpus' },
};
export default function CorpusPage() {
  const { byId, byText, catalog } = threads();
  const center = byId.get('the-center');
  const first = center?.rows[0];
  return (
    <main className="max-w-5xl w-full mx-auto px-4 py-9">
      <h1 className="font-serif text-4xl sm:text-5xl font-semibold">Corpus</h1>
      <p className="font-serif text-xl my-3 max-w-2xl">
        Follow a concept through the writing of Adam Katz and Dennis Bouvard. Choose a year to read the passages in
        context.
      </p>
      <p className="text-sm text-[var(--ink-2)]">
        {catalog.length} threads across {byText.size} mapped texts ·{' '}
        <a href="#index" className="underline">
          Find a thread
        </a>
      </p>
      <div className="mt-7 grid md:grid-cols-[1.55fr_1fr] gap-8 border-y border-[var(--hairline)] py-6">
        <div className="min-w-0">
          {center && first && (
            <>
              <h2 className="font-serif text-3xl">
                <Link prefetch={false} href="/corpus/the-center" className="text-[var(--accent)] hover:underline">
                  The Center →
                </Link>
              </h2>
              <Timeline thread={center} base="/corpus/the-center" />
              <blockquote className="font-serif text-xl leading-relaxed">{first.sentence}</blockquote>
              <a className="mt-2 block text-sm underline" href={passageHref(first.slug, first.sentence)}>
                {first.title} · {first.date}
              </a>
            </>
          )}
        </div>
        <div>
          <h2 className="text-sm font-semibold">Other starting points</h2>
          <nav className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
            {featured.slice(1).map(
              (id) =>
                byId.has(id) && (
                  <a key={id} className="text-[var(--accent)] underline underline-offset-4" href={`/corpus/${id}`}>
                    {byId.get(id)!.name}
                  </a>
                ),
            )}
          </nav>
        </div>
      </div>
      <Orbit />
      <FindThread items={catalog} />
      <p className="mt-7 text-sm text-[var(--ink-2)]">
        Passages are checked against the public archive. Roles and connections are editorial classifications
        assisted by AI. The earliest mapped passage may differ from the first use of a word. The 3D map also
        includes literal matches and references.
      </p>
    </main>
  );
}
