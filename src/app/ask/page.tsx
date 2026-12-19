import { PassageProvider } from '@/components/PassageReader';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { explanationTerm, permanentConcept } from '@/lib/query-shape';
import { Suspense } from 'react';
import AskClient from './AskClient';

export const metadata: Metadata = {
  title: 'Ask AI',
  description: 'Ask a question and get an AI answer with citations and related excerpts from the Center Study archive.',
  robots: { index: false, follow: true },
};

// The page reads its search params on the server ON PURPOSE, although only the
// client component uses them. A fully static page is cached by Next's client
// router as one entry for every ?q=, and that entry remembers the first
// question's URL — so asking a second question (home box → back → ask again)
// navigated to the FIRST question's URL and showed its answer (Next 16.2.1).
// Awaiting searchParams makes the route vary by query, so each question gets
// its own entry.
//
// Next 16.4.6 fixes the router itself (verified 2026-11-17 by removing this
// on a test build: the second question went to its own URL). The await is
// kept as a guard in case that behaviour ever regresses; removing it only
// makes this page static again.
export default async function AskPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const {q,depth} = await searchParams;
  const term = typeof q==='string' && explanationTerm(q);
  const slug = term && permanentConcept(term);
  if (slug && !depth) redirect('/concepts/'+slug+'/explanation');
  return (
    // The fallback renders during hydration — on a phone connection a blank
    // div here showed as a long white flash before the UI popped in.
    <Suspense
      fallback={
        <div className="h-[calc(100vh-3rem)] bg-white dark:bg-gray-950 flex items-center justify-center">
          <p className="text-xs font-mono uppercase tracking-widest text-gray-400 dark:text-gray-600 animate-pulse">
            Ask AI
          </p>
        </div>
      }
    >
      <PassageProvider><AskClient /></PassageProvider>
    </Suspense>
  );
}
