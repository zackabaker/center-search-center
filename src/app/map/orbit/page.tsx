import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Corpus in motion' };

export default function CorpusOrbitPage() {
  return (
    <>
      <Link href="/map" className="text-sm text-[var(--ink-2)] hover:underline">
        ← Archive map
      </Link>
      <h1 className="mt-3 mb-1 font-serif text-3xl font-bold leading-tight sm:text-4xl">
        Corpus in motion
      </h1>
      <p className="mb-5 max-w-2xl text-[var(--ink-2)]">
        Follow a concept from its earliest recorded use to the passages that take it up again.
      </p>
      <iframe
        src="/map/orbit/figure"
        title="Interactive map of concept use over time"
        className="block h-[max(630px,calc(100svh-215px))] max-h-[1000px] w-full border-0"
      />
    </>
  );
}
