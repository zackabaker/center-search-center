'use client';

import Link from 'next/link';
import { searchHref } from '@/lib/query-shape';

// Under a keyword search: one link to the same search as an AI answer. No AI
// prose on the keyword page itself, not even for a concept (owner direction,
// 2026-11-29) — the concept card above already gives the verbatim definition.
export default function SearchAnswer({ query, className = '' }: { query: string; className?: string }) {
  const q = query.trim();
  if (q.length < 2) return null;
  return (
    <p className={className}>
      <Link href={searchHref(q, 'answer')} className="text-sm font-medium text-gray-900 underline underline-offset-4 dark:text-gray-100">
        AI answer for “{q}” →
      </Link>
    </p>
  );
}
