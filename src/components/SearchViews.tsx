'use client';

import Link from 'next/link';
import { answerForSearch, searchHref, type SearchView } from '@/lib/query-shape';

const VIEWS: { id: SearchView; label: string; hint: string }[] = [
  { id: 'answer', label: 'AI answer', hint: 'Get an answer with links to the original texts' },
  { id: 'exact', label: 'Text search', hint: 'Find words or phrases in the archive' },
  { id: 'similar', label: 'Meaning search', hint: 'Find the same idea expressed in different words' },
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
    <><nav aria-label="Search modes" className="flex justify-between sm:justify-start gap-2 sm:gap-7 border-b border-[var(--hairline)]">
      {VIEWS.map((v) => (
        <Link
          key={v.id}
          data-search-action={active === v.id ? undefined : 'ux:switch-' + v.id}
          prefetch={false}
          href={v.id === 'answer' ? answerHref ?? answerForSearch(q) : searchHref(q, v.id)}
          title={v.hint}
          aria-current={v.id === active ? 'page' : undefined}
          onClick={(e) => { if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && onPick && onPick(v.id)) e.preventDefault(); }}
          className={`flex items-center justify-center text-center min-h-11 -mb-px border-b-2 text-[13px] sm:text-sm leading-tight transition-colors ${
            v.id === active
              ? 'font-semibold text-[var(--accent)] border-[var(--accent)]'
              : 'font-medium text-[var(--ink-2)] border-transparent hover:text-[var(--accent)] hover:border-[var(--hairline)]'
          }`}
        >
          {v.label}
        </Link>
      ))}
    </nav>
    <p className="mt-2 text-[13px] text-[var(--ink-2)]" aria-live="polite">{VIEWS.find(v => v.id === active)?.hint}</p></>
  );
}
