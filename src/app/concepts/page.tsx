import type { Metadata } from 'next';
import Link from 'next/link';
import { conceptNotes } from '@/data/guide/concept-notes';
import { directory } from '@/data/guide/concept-directory';
import ConceptDirectory from '@/components/ConceptDirectory';
import BackToReading from '@/components/BackToReading';
import ConceptsHeader from './ConceptsHeader';

export const metadata: Metadata = {
  title: 'Concepts',
  description: 'Explore the vocabulary of Center Study through definitions, AI explanations and passages from the archive.',
  alternates: { canonical: 'https://center.study/concepts' },
};

export default function ConceptsPage() {
  return (
    <main className="max-w-3xl w-full mx-auto px-4 py-8 sm:py-12">
      <Link href="/" className="text-sm text-[var(--ink-2)] hover:underline">← Home</Link>
      <h1 className="font-serif text-[2.6rem] sm:text-5xl font-medium mt-4 mb-2">Concepts</h1>
      <p className="text-sm text-[var(--ink-2)] mb-5">
        Explore {directory.length} ideas through examples, original passages and guided reading.
      </p>
      <BackToReading />
      <ConceptsHeader active="concepts" />
      <ConceptDirectory entries={directory.map(e => ({ ...e, intro: conceptNotes[e.slug].intro }))} />
    </main>
  );
}
