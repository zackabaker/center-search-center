'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { markDiscover } from '@/lib/log-share';

const SOURCE_LABELS: Record<string, string> = {
  gablog: 'GABlog',
  substack: 'Substack',
  pdf: 'PDF',
  book: 'Anthropomorphics',
  lecture: 'Lecture',
};

interface PostPick {
  slug: string;
  title: string;
  source: string;
  date: string | null;
  readingTime: number;
}

export default function RandomPostButton() {
  const [picks, setPicks] = useState<PostPick[]>([]);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  function shuffle() {
    setFailed(false);
    setLoading(true);
    setAttempt(n => n + 1);
  }

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    fetch('/api/random?n=3', { signal })
      .then(response => {
        if (!response.ok) throw new Error('Discovery unavailable');
        return response.json();
      })
      .then(data => { if (!signal.aborted) setPicks(data); })
      .catch(() => { if (!signal.aborted) setFailed(true); })
      .finally(() => { if (!signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);

  return (
    <div>
      <div className="flex items-end justify-between mb-3">
        <div>
          <h2 className="font-serif text-[1.625rem] font-medium leading-tight">
            Discover
          </h2>
          <p className="text-sm text-[var(--ink-2)] mt-1">
            Three texts from the archive — different every visit
          </p>
        </div>
        <button
          onClick={shuffle}
          disabled={loading}
          className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-gray-400 dark:hover:border-gray-500 hover:text-gray-800 dark:hover:text-gray-200 transition-colors disabled:opacity-40"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Shuffle
        </button>
      </div>

      <div className="border-t border-gray-900 dark:border-gray-200">
        {failed && <p role="status" className="text-sm py-3">Couldn’t load new essays. Try Shuffle again.</p>}
        {loading && picks.length === 0 && (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse" />
            ))}
          </div>
        )}
        {picks.map((post) => (
          <Link
            key={post.slug}
            href={`/post/${post.slug}`}
            onClick={() => markDiscover(post.slug)}
            className="group flex items-center justify-between gap-3 py-3.5 border-b border-gray-200 dark:border-gray-700"
          >
            <div className="min-w-0 flex-1">
              <p className="text-xs text-gray-400 dark:text-gray-500 mb-0.5">
                {SOURCE_LABELS[post.source] ?? post.source}
                {post.date ? (() => { const m = post.date.match(/\b(19|20)\d{2}\b/); return m ? ` · ${m[0]}` : ''; })() : ''}
                {post.readingTime && !Number.isNaN(post.readingTime) ? ` · ${post.readingTime} min` : ''}
              </p>
              <p className="font-serif text-[1.1875rem] font-medium text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 leading-[1.25] transition-colors">
                {post.title}
              </p>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-300 dark:text-gray-700 group-hover:text-gray-500 dark:group-hover:text-gray-400 flex-shrink-0 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        ))}
      </div>
    </div>
  );
}
