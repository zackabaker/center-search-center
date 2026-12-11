import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { isOwner } from '@/lib/analytics-auth';
import { TALK_PATH, talkView } from '@/lib/talk-edits';
import IntroPage from '../page';

// The talk as it would read if the draft were published. Owner only.
export const metadata: Metadata = { title: 'Draft of the talk', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function PreviewTalkPage() {
  const h = await headers();
  if (process.env.NODE_ENV === 'production' && !isOwner(new Request(`https://center.study${TALK_PATH}/preview`, { headers: { cookie: h.get('cookie') ?? '' } }))) notFound();
  talkView().draft = true;
  return (
    <>
      <p className="mx-auto mt-4 w-full max-w-3xl rounded-md border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
        Draft. Only you can see this page. <a href={`${TALK_PATH}/edit`} className="underline">Back to the editor</a>
      </p>
      <IntroPage />
    </>
  );
}
