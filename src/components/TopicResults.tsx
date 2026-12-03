'use client';

import Link from 'next/link';
import { findTopic } from '@/lib/search-topics';
import { ResultOpen, RESULT_LIST, RESULT_META, RESULT_ROW, RESULT_TAG, RESULT_TEXT, RESULT_TITLE } from '@/components/SearchResultRow';

const SOURCE_LABELS: Record<string, string> = {
  substack: 'Substack essay', gablog: 'GABlog post', book: 'Anthropomorphics', pdf: 'Essay',
  reddit: 'Reddit', twitter: 'X thread', chronicle: 'Chronicle · Gans', ap: 'Anthropoetics',
};

// Above the keyword results when the query names a curated topic: the texts
// that take it up, each with a verbatim sentence, in the keyword-row style.
export default function TopicResults({ query, className = '' }: { query: string; className?: string }) {
  const topic = findTopic(query);
  if (!topic) return null;
  return (
    <section className={className} aria-label={topic.label}>
      <h2 className="text-xs font-mono uppercase tracking-widest text-gray-900 dark:text-gray-100 mb-3">{topic.label}</h2>
      <div className={RESULT_LIST}>
        {topic.texts.map((t) => (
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
              <ResultOpen />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
