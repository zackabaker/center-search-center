import Link from 'next/link';
import type { Metadata } from 'next';
import { SEARCH_TOPICS, topicHref, topicName, topicScope } from '@/lib/search-topics';
import { droppedTopicIds } from '@/lib/topic-decisions';
import TopicVerdict from '@/components/TopicVerdict';
import DroppedTopics from './DroppedTopics';

// /topics — every curated topic, A–Z: its name, what it covers, how many texts.
// Topics the owner has dropped are left out; the owner sees them at the foot.

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Topics in Center Study',
  description: 'Subjects the Center Study texts take up, each with a reading list and a passage from every text in the author’s words.',
  alternates: { canonical: 'https://center.study/topics' },
};

export default async function TopicsIndex() {
  const dropped = await droppedTopicIds();
  const byName = [...SEARCH_TOPICS].sort((a, b) => topicName(a).localeCompare(topicName(b)));
  const topics = byName.filter((t) => !dropped.has(t.id));
  return (
    <main className="max-w-3xl w-full mx-auto px-4 py-10">
      <h1 className="font-serif text-3xl sm:text-4xl font-bold leading-tight mb-4 text-gray-900 dark:text-white">Topics</h1>
      {/* The same tab bar as /concepts, so the three lists read as one section. */}
      <div className="flex items-center gap-1 mb-8 border-b border-gray-200 dark:border-gray-800 overflow-x-auto no-scrollbar">
        <span aria-current="page" className="px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap shrink-0 -mb-px border-gray-900 dark:border-white text-gray-900 dark:text-white">Topics</span>
        {[['/concepts', 'Core Concepts'], ['/concepts/glossary', 'Glossary'], ['/corpus','Corpus']].map(([href, label]) => (
          <Link key={href} href={href} prefetch={false} className="px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap shrink-0 transition-colors -mb-px border-transparent text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
            {label}
          </Link>
        ))}
      </div>
      <div className="border-t border-gray-900 dark:border-gray-200">
        {topics.map((t) => (
          <div key={t.id} className="flex items-start gap-4 py-4 border-b border-gray-200 dark:border-gray-700">
            <Link href={topicHref(t)} prefetch={false} className="group block flex-1 min-w-0">
              <p className="font-serif text-xl font-semibold text-gray-900 dark:text-gray-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                {topicName(t)}
              </p>
              {topicScope(t) && <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{topicScope(t)}</p>}
              <p className="mt-1 text-xs text-gray-400">{t.texts.length} texts</p>
            </Link>
            <TopicVerdict id={t.id} className="shrink-0 pt-1" />
          </div>
        ))}
      </div>
      <DroppedTopics topics={byName.filter((t) => dropped.has(t.id)).map((t) => ({ id: t.id, name: topicName(t) }))} />
    </main>
  );
}
