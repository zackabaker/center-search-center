import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { isOwner } from '@/lib/analytics-auth';

// The archive map is a trial: owner-only on the live site until the owner has
// reviewed it (2026-12-08). Open in local development, where it shows nothing
// but public texts.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function MapLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === 'production') {
    const h = await headers();
    if (!isOwner(new Request('https://center.study/map', { headers: { cookie: h.get('cookie') ?? '' } }))) notFound();
  }
  return <main className="max-w-4xl w-full mx-auto px-4 py-10">{children}</main>;
}
