import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { isOwner } from '@/lib/analytics-auth';

export const metadata: Metadata = { title: 'Corpus', robots: { index: false, follow: false } };

export default async function CorpusPage() {
  const request = new Request('https://center.study/corpus', { headers: await headers() });
  if (!isOwner(request)) notFound();

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:py-8">
      <h1 className="font-serif text-3xl font-bold leading-tight sm:text-4xl">Corpus</h1>
      <p className="mt-2 mb-4 text-[var(--ink-2)]">
        Select a thread to trace a concept through the archive, year by year and passage by passage.
      </p>
      <iframe
        src="/map/orbit/figure"
        title="Concepts through time in the Center Study corpus"
        className="block h-[max(695px,calc(100svh-190px))] max-h-[1100px] w-full border-0"
      />
    </main>
  );
}
