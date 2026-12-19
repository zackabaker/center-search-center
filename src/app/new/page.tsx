import Link from 'next/link';
import { getPublicPosts } from '@/lib/parser';
import { parsePostDate } from '@/lib/dates';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'New arrivals',
  description:
    'The latest Substack essays by Dennis Bouvard.',
  alternates: { canonical: 'https://center.study/new' },
};

// The corpus refreshes on deploy (Substack ingestion runs at build time, on a
// twice-weekly schedule); revalidate keeps the page honest between deploys.
export const revalidate = 3600;

function monthKey(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export default function NewPage() {
  const posts = getPublicPosts()
    .filter(p => p.source === 'substack' && p.url?.startsWith('https://dennisbouvard.substack.com/p/'))
    .map((p) => ({ p, d: parsePostDate(p.date) }))
    .filter((x): x is { p: (typeof x)['p']; d: Date } => x.d !== null)
    .sort((a, b) => b.d.getTime() - a.d.getTime())
    .slice(0, 30);

  // Group by month, newest first
  const groups: { label: string; items: typeof posts }[] = [];
  for (const item of posts) {
    const label = monthKey(item.d);
    const g = groups.find((x) => x.label === label);
    if (g) g.items.push(item);
    else groups.push({ label, items: [item] });
  }

  return (
    <main className="edition-page max-w-3xl">
      <h1 className="edition-title">New arrivals</h1>
      <Link href="/browse/substack" className="edition-link text-sm">Dennis Bouvard · Substack →</Link>
      {groups.map(({ label, items }) => (
        <section key={label} className="mt-10">
          <h2 className="edition-label mb-3">{label}</h2>
          {items.map(({p,d}) => (
            <Link key={p.slug} prefetch={false} href={'/post/' + p.slug}
              className="group flex items-baseline gap-4 border-t border-[var(--hairline)] py-4">
              <time dateTime={d.toISOString().slice(0,10)} className="text-sm text-[var(--ink-2)] tabular-nums shrink-0">
                {String(d.getDate()).padStart(2,'0')}
              </time>
              <span className="font-serif text-xl sm:text-2xl leading-snug group-hover:underline">{p.title}</span>
            </Link>
          ))}
        </section>
      ))}
    </main>
  );
}
