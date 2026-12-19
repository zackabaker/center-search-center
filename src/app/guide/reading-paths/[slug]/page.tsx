import { notFound } from 'next/navigation';
import Link from 'next/link';
import { READING_PATHS, getPathBySlug } from '@/data/guide/reading-paths';
import ActivePathTracker from '@/components/ActivePathTracker';
import PathOrientation from '@/components/PathOrientation';
import type { Metadata } from 'next';

export function generateStaticParams() {
  return READING_PATHS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const path = getPathBySlug(slug);
  if (!path) return {};
  return {
    title: `${path.title} — Reading Paths`,
    alternates: { canonical: `https://center.study/guide/reading-paths/${slug}` },
    description: `${path.title}: ${path.posts.length} texts.`,
  };
}

export default async function ReadingPathPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const path = getPathBySlug(slug);
  if (!path) notFound();

  return (
    <main className="max-w-3xl w-full mx-auto px-4 py-10">
      <ActivePathTracker pathSlug={path.slug} />
      <div className="mb-8">
        <Link href="/guide/reading-paths" className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors">
          ← Reading paths
        </Link>
        <h1 className="edition-title">{path.title}</h1>
      </div>

      <PathOrientation />

      <ol className="list-decimal pl-6 marker:text-[var(--accent)] marker:tabular-nums">
        {path.posts.map((post) => (
          <li key={post.slug} className="py-5 border-t border-[var(--hairline)] pl-2">
            <Link
              href={'/post/'+post.slug+'?back=%2Fguide%2Freading-paths%2F'+slug}
              className="font-serif font-medium text-[22px] leading-tight hover:text-[var(--accent)] transition-colors"
            >
              {post.title}
            </Link>{' '}
            <span className="text-sm text-gray-500 dark:text-gray-400">({post.source})</span>
          </li>
        ))}
      </ol>
    </main>
  );
}
