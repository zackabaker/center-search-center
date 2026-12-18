import ShareOpened from './ShareOpened';
import { notFound } from 'next/navigation';
import { readShare } from '@/lib/shared-answers';
import AnswerSnapshot from '../../AnswerSnapshot';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Shared answer', robots: { index: false, follow: false } };

export default async function SharedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const record = await readShare(id);
  if (!record) notFound();
  return (
    <>
      <ShareOpened id={id} />
      <AnswerSnapshot key={id} initial={{ ...record, origin: 'shared' }} />
    </>
  );
}
