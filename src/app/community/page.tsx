import type { Metadata } from 'next';
import CommunityFeed from '@/components/community/CommunityFeed';

export const metadata: Metadata = {
  title: 'What others are reading',
  description: 'Recent essays and popular passages from readers who choose to contribute anonymously.',
  robots: { index: false },
};

export default async function CommunityPage({ searchParams }: { searchParams: Promise<{ preview?: string }> }) {
  const preview = (await searchParams).preview === '1';
  return (
    <main className="mx-auto w-full max-w-2xl px-5 pt-10 pb-28 sm:pt-16">
      <h1 className="font-serif text-4xl font-medium leading-tight tracking-tight sm:text-5xl">What others are reading</h1>
      <p className="mt-3 mb-9 leading-relaxed text-[var(--ink-2)]">
        A week of reading across the archive, shared anonymously.
      </p>
      <CommunityFeed key={String(preview)} preview={preview} />
    </main>
  );
}
