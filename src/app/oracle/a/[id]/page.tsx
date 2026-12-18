import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import AnswerSnapshot from '@/app/ask/AnswerSnapshot';
import { getKept } from '@/lib/tutor/kept';

// A kept tutor answer on a page of its own: the question, the answer with its
// quotations and paragraph links, and the passages it drew on. Open to anyone
// (no account needed to read it), marked as AI-written, and kept out of
// search engines.

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const kept = await getKept((await params).id);
  return {
    title: kept ? kept.q : 'The Tutor',
    description: 'An answer from the Center Study tutor, an AI working from the archive.',
    robots: { index: false, follow: true },
  };
}

export default async function KeptAnswerPage({ params }: Props) {
  const { id } = await params;
  const kept = await getKept(id);
  // Nothing kept under this id (yet): the tutor's own page has the questions.
  if (!kept) redirect('/ask');

  return <AnswerSnapshot key={kept.id} initial={{
    question: kept.q, content: kept.a, origin: 'prepared',
    tutor: { kept: kept.id, sources: kept.sources ?? [], whole: kept.whole ?? [] },
  }} />;
}
