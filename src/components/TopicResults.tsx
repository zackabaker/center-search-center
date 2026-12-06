'use client';

import Link from 'next/link';
import { findTopics, topicHref, topicName, topicScope } from '@/lib/search-topics';
import { useDroppedTopics } from '@/components/TopicVerdict';
import { ResultOpen, RESULT_LIST, RESULT_META, RESULT_ROW, RESULT_TAG, RESULT_TEXT, RESULT_TITLE } from '@/components/SearchResultRow';

const SOURCE_LABELS: Record<string, string> = {
  substack: 'Substack essay', gablog: 'GABlog post', book: 'Anthropomorphics', pdf: 'Essay',
  reddit: 'Reddit', twitter: 'X thread', chronicle: 'Chronicle · Gans', ap: 'Anthropoetics',
};

// How many of a topic's texts show on the search page before "All N texts →".
const PREVIEW = 3;

// Above the keyword results when the query names a curated topic: the texts
// that take it up, each with a verbatim sentence, in the keyword-row style.
export default function TopicResults({ query, className = '' }: { query: string; className?: string }) {
  const dropped = useDroppedTopics();
  const topics = findTopics(query).filter((t) => !dropped.has(t.id));
  if (topics.length === 0) return null;
  return (
    <div className={className}>
      {topics.map((topic, i) => (
        <section key={topic.id} className={i > 0 ? 'mt-8' : ''} aria-label={topic.label}>
          <p className="text-xs font-mono uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-1">Topic</p>
          <h2 className="mb-1">
            <Link
              href={topicHref(topic)}
              className="font-serif text-2xl font-semibold text-gray-900 dark:text-white underline decoration-gray-300 dark:decoration-gray-600 underline-offset-4 hover:text-blue-600 dark:hover:text-blue-400 hover:decoration-current"
            >
              {topicName(topic)}
            </Link>
          </h2>
          {topicScope(topic) && <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">{topicScope(topic)}</p>}
          <div className={RESULT_LIST}>
            {topic.texts.slice(0, PREVIEW).map((t) => (
              <Link
                key={t.slug}
                href={`/post/${t.slug}?q=${encodeURIComponent(t.text.replace(/^…/, '').split(/\s+/).slice(0, 8).join(' '))}`}
                prefetch={false}
                className={RESULT_ROW}
              >
                <div className={RESULT_META}>
                  <span className={RESULT_TAG}>{SOURCE_LABELS[t.source] ?? t.source}</span>
                  {t.date && <span className="text-xs text-gray-400">{t.date}</span>}
                </div>
                <p className={RESULT_TITLE}>{t.title}</p>
                <p className={RESULT_TEXT}>{t.text}</p>
                <div className="flex justify-end">
                  <ResultOpen label="Read it from this passage" />
                </div>
              </Link>
            ))}
          </div>
          {topic.texts.length > PREVIEW && (
            <Link
              href={topicHref(topic)}
              className="mt-3 inline-block text-sm font-medium text-gray-900 dark:text-gray-100 underline underline-offset-4 hover:text-blue-600 dark:hover:text-blue-400"
            >
              All {topic.texts.length} texts on {topicName(topic)} →
            </Link>
          )}
        </section>
      ))}
    </div>
  );
}
