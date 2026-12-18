'use client';

import Link from 'next/link';
import { answerForSearch, searchHref, type SearchView } from '@/lib/query-shape';

// Named for what the reader gets (owner direction, 2026-11-19): the words
// themselves, an answer from the AI tutor, or passages that mean the same.
const VIEWS: { id: SearchView; label: string; hint: string }[] = [
  { id: 'exact', label: 'Keywords', hint: 'Every place these words appear' },
  { id: 'answer', label: 'AI answer', hint: 'An answer from the tutor, with the passages behind it' },
  { id: 'similar', label: 'Similar passages', hint: 'Passages that say something like this, in any wording' },
];

// The three ways to read one query. The site picks the first by the query's
// shape; these let the reader switch. `onPick` handles a switch in place (the
// search page flips between exact and similar without a navigation).
export default function SearchViews({
  q, active, onPick, answerHref,
}: {
  q: string;
  active: SearchView;
  answerHref?: string;
  onPick?: (view: SearchView) => boolean;
}) {
  return (
    <nav aria-label="Ways to read this search" className="flex justify-between sm:justify-start gap-2 sm:gap-6 border-b border-gray-900 dark:border-gray-200">
      {VIEWS.map((v) => (
        <Link
          key={v.id}
          data-search-action={active === v.id ? undefined : 'ux:switch-' + v.id}
          prefetch={false}
          href={v.id === 'answer' ? answerHref ?? answerForSearch(q) : searchHref(q, v.id)}
          title={v.hint}
          aria-current={v.id === active ? 'page' : undefined}
          onClick={(e) => { if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && onPick && onPick(v.id)) e.preventDefault(); }}
          className={`flex items-center min-h-11 text-[13px] sm:text-sm whitespace-nowrap transition-colors ${
            v.id === active
              ? 'font-semibold text-gray-900 dark:text-white shadow-[inset_0_-3px_0_var(--foreground)]'
              : 'font-medium text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
          }`}
        >
          {v.label}
        </Link>
      ))}
    </nav>
  );
}
