import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { isOwner } from '@/lib/analytics-auth';
import { TALK_BLOCKS, TALK_PATH, talkDraft, talkEdits } from '@/lib/talk-edits';
import TalkEditor from './TalkEditor';

export const metadata: Metadata = { title: 'Edit the talk', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function EditTalkPage() {
  const h = await headers();
  // Open in local development (no owner cookie there, and no store to save to).
  if (process.env.NODE_ENV === 'production' && !isOwner(new Request(`https://center.study${TALK_PATH}/edit`, { headers: { cookie: h.get('cookie') ?? '' } }))) notFound();
  const [draft, published] = await Promise.all([talkDraft(), talkEdits()]);
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="font-serif text-3xl font-bold leading-tight">Edit the talk</h1>
      <TalkEditor blocks={TALK_BLOCKS} saved={draft} published={published} talkPath={TALK_PATH} />
    </main>
  );
}
