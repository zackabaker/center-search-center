import { notFound } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import GoBack from '@/components/GoBack';
import { SEARCH_TOPICS, getTopic, topicName, topicScope } from '@/lib/search-topics';
import TopicVerdict from '@/components/TopicVerdict';
import { droppedTopicIds } from '@/lib/topic-decisions';
import { RESULT_LIST, RESULT_META, RESULT_ROW, RESULT_TAG, RESULT_TEXT, RESULT_TITLE } from '@/components/SearchResultRow';

// /topics/<id> — a curated reading list for a subject the texts take up under
// other words (owner direction, 2026-12-05). Every line on the page is the
// topic's name and scope, the texts' titles, and one verbatim sentence from
// each; nothing is written for the page.

const SOURCE_LABELS: Record<string, string> = {
  substack: 'Substack essay', gablog: 'GABlog post', book: 'Anthropomorphics', pdf: 'Essay', lecture: 'Lecture',
};

export const revalidate = 3600;

export function generateStaticParams() {
  return SEARCH_TOPICS.map((t) => ({ id: t.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const t = getTopic(id);
  if (!t) return { title: 'Topic not found' };
  return {
    title: `${topicName(t)} in Center Study: ${t.texts.length} texts and passages`,
    description: `${topicName(t)} in Center Study: ${topicScope(t)}. ${t.texts.length} texts from the archive, each with a passage in the author’s words.`,
    alternates: { canonical: `https://center.study/topics/${t.id}` },
    ...(t.thin ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function TopicPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = getTopic(id);
  if (!t || (await droppedTopicIds()).has(t.id)) notFound();
  const name = topicName(t);
  const dates = t.texts.map(x=>x.date?.match(/\b(?:19|20)\d{2}\b/)?.[0] ?? 'Undated');
  const years = [...new Set(dates)].sort();
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    description: topicScope(t),
    url: `https://center.study/topics/${t.id}`,
    hasPart: t.texts.map((x) => ({ '@type': 'CreativeWork', name: x.title, url: `https://center.study/post/${x.slug}` })),
  };

  return (
    <main className="max-w-3xl w-full mx-auto px-4 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <div className="mb-8">
        <GoBack label="← Back" />
        <Link href="/topics" prefetch={false} className="block text-xs font-mono text-gray-400 dark:text-gray-500 uppercase tracking-widest mt-4 mb-1 hover:text-blue-600">Topic</Link>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold leading-tight mb-2 text-gray-900 dark:text-white">{name}</h1>
        {topicScope(t) && <p className="text-base text-gray-500 dark:text-gray-400">{topicScope(t)}</p>}
        <div className="mt-3 flex items-center gap-4"><p className="text-sm text-gray-400">{t.texts.length} texts</p><TopicVerdict id={t.id} /></div>
      </div>
      {years.length>1 && <nav aria-label="Jump to first text from a year" className="mb-5 flex flex-wrap gap-3 text-sm">
        {years.map(y=><a key={y} className="underline text-[var(--accent)]" href={`#text-${dates.indexOf(y)}`}>{y} ({dates.filter(d=>d===y).length})</a>)}
      </nav>}
      <div className={RESULT_LIST}>
        {t.texts.map((x,i) => (
          <Link
            key={x.slug} id={`text-${i}`}
            href={`/post/${x.slug}?q=${encodeURIComponent(x.text.replace(/^…/, '').split(/\s+/).slice(0, 8).join(' '))}`}
            prefetch={false}
            className={RESULT_ROW+' scroll-mt-20'}
          >
            <div className={RESULT_META}>
              <span className={RESULT_TAG}>{SOURCE_LABELS[x.source] ?? x.source}</span>
              {x.date && <span className="text-xs text-gray-400">{x.date}</span>}
            </div>
            <p className={RESULT_TITLE}>{x.title}</p>
            <p className={RESULT_TEXT}>{x.text}</p>
            <p className="text-sm font-medium text-gray-900 dark:text-gray-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">
              Read it from this passage →
            </p>
          </Link>
        ))}
      </div>
    </main>
  );
}
