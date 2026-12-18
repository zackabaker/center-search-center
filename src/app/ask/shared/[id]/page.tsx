import ShareOpened from './ShareOpened';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { readShare } from '@/lib/shared-answers';
import Markdown from '@/app/oracle/Markdown';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Shared answer', robots: { index: false, follow: false } };

export default async function SharedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const record = await readShare(id);
  if (!record) notFound();
  return (
    <main className="max-w-3xl w-full mx-auto px-5 py-10 pb-28 [overflow-wrap:anywhere]">
      <ShareOpened id={id} />
      <p className="text-xs uppercase tracking-widest mb-4 text-[var(--ink-2)]">AI answer shared by a reader</p>
      <h1 className="font-serif text-3xl leading-tight mb-6">{record.question}</h1>
      <Markdown archiveOnly text={record.content} />
      <footer className="border-t border-[var(--hairline)] mt-8 pt-5 text-sm">
        <p className="text-[var(--ink-2)] mb-4">This is a reader’s copy. Check the linked passages against the archive.</p>
        <Link href="/" className="font-medium text-[var(--accent)]">Search Center Study →</Link>
      </footer>
    </main>
  );
}
