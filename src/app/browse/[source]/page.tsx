import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import BrowseSourceClient from '@/components/BrowseSourceClient';
import YearNav from '@/components/YearNav';
import { getPublicPosts } from '@/lib/parser';
import { collections, dateSpan, inCollection, mainCollections, publicationOrder, publishedYear, referenceCollections, type Collection } from '../catalog';
import styles from '../library.module.css';

export const revalidate = 3600;

const tabs = ['all', ...mainCollections, ...referenceCollections] as const;
function valid(source: string): source is Collection {
  return Object.hasOwn(collections, source);
}

export function generateStaticParams() {
  // The larger aggregated and reference lists must render on demand to
  // stay below the ISR fallback limit.
  return ['substack', 'gablog', 'book', 'pdf', 'reddit', 'twitter'].map(source => ({ source }));
}

type SourceProps = { params: Promise<{ source: string }> };

export async function generateMetadata({ params }: SourceProps): Promise<Metadata> {
  const { source } = await params;
  if (!valid(source)) return {};
  const meta = collections[source];
  const hasFeed = ['substack', 'gablog', 'book', 'pdf', 'chronicle', 'ap'].includes(source);
  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: `https://center.study/browse/${source}`,
      ...(hasFeed ? {
        types: { 'application/rss+xml': [{ url: `https://center.study/feed/${source}`, title: `${meta.title} — RSS` }] },
      } : {}),
    },
  };
}

// The client reads ?from=&to=. Awaiting searchParams here would void ISR.
export default async function BrowseSourcePage({ params }: SourceProps) {
  const { source } = await params;
  if (!valid(source)) notFound();
  const meta = collections[source];
  const posts = inCollection(getPublicPosts(), source);
  const threadSource = source === 'reddit' || source === 'twitter' || source === 'threads';
  const years = source === 'chronicle' || source === 'ap'
    ? [...new Set(posts.map(p => publishedYear(p.date)).filter((y): y is number => y !== null))].sort((a,b) => a-b)
    : [];

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://center.study' },
      { '@type': 'ListItem', position: 2, name: 'Library', item: 'https://center.study/browse' },
      { '@type': 'ListItem', position: 3, name: meta.title, item: `https://center.study/browse/${source}` },
    ],
  };

  return (
    <main className="edition-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb).replace(/</g, '\\u003c') }} />
      <header>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <Link className="edition-link text-sm py-2" href="/browse">← Library</Link>
          <span className="edition-label">
            {[posts.length.toLocaleString('en-US') + (posts.length === 1 ? ' text' : ' texts'), dateSpan(posts)].filter(Boolean).join(' · ')}
          </span>
        </div>
        <h1 className="edition-title">{meta.title}</h1>
        <p className="edition-deck">{meta.description}</p>
        {source === 'book' && <Link href="/anthropomorphics" className="edition-link inline-flex py-3">Read in chapter order →</Link>}
        {threadSource && (
          <div className="flex gap-5 text-sm">
            {(['reddit', 'twitter'] as const).map(s => (
              <Link key={s} href={`/browse/${s}`} aria-current={source === s ? 'page' : undefined} className="edition-link py-3">
                {collections[s].name}{source === 'threads' && ` · ${posts.filter(p => p.source === s).length}`}
              </Link>
            ))}
          </div>
        )}
      </header>
      <nav className={styles.sources} aria-label="Library collections">
        {tabs.map(tab => (
          <Link key={tab} href={`/browse/${tab}`} prefetch={false} aria-current={source === tab ? 'page' : undefined}>
            {collections[tab].name}
          </Link>
        ))}
      </nav>

      {years.length > 1 && (
        <Suspense fallback={<div className="mb-6 h-7" />}>
          <YearNav years={years} src={source} />
        </Suspense>
      )}
      <Suspense fallback={<p role="status" className="edition-muted">Loading the index…</p>}>
        <BrowseSourceClient
          key={source}
          posts={posts.map(p => ({
            slug: p.slug,
            title: p.title,
            date: p.date,
            order: publicationOrder(p.date),
            source: p.source,
            excerpt: p.excerpt,
            wordCount: p.content.split(/\s+/).length,
            searchText: (p.title + ' ' + p.content.slice(0, 2000)).toLowerCase(),
          }))}
          source={source}
          totalCount={posts.length}
        />
      </Suspense>
    </main>
  );
}
