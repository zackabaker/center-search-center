import Link from 'next/link';
import type { Metadata } from 'next';
import { SEARCH_TOPICS, topicHref, topicName, topicScope } from '@/lib/search-topics';

// /topics — every curated topic, A–Z: its name, what it covers, how many texts.

export const metadata: Metadata = {
  title: 'Topics',
  description: 'Subjects the Center Study texts take up, each with a reading list and a passage from every text in the author’s words.',
  alternates: { canonical: 'https://center.study/topics' },
};

export default function TopicsIndex() {
  const topics = [...SEARCH_TOPICS].sort((a, b) => topicName(a).localeCompare(topicName(b)));
  return (
    <main className="max-w-3xl w-full mx-auto px-4 py-10">
      <h1 className="font-serif text-3xl sm:text-4xl font-bold leading-tight mb-8 text-gray-900 dark:text-white">Topics</h1>
      <div className="border-t border-gray-900 dark:border-gray-200">
        {topics.map((t) => (
          <Link
            key={t.id}
            href={topicHref(t)}
            prefetch={false}
            className="group block py-4 border-b border-gray-200 dark:border-gray-700"
          >
            <p className="font-serif text-xl font-semibold text-gray-900 dark:text-gray-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">
              {topicName(t)}
              {t.draft && <span className="ml-2 align-middle text-xs font-mono uppercase text-amber-600">draft</span>}
            </p>
            {topicScope(t) && <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{topicScope(t)}</p>}
            <p className="mt-1 text-xs text-gray-400">{t.texts.length} texts</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
