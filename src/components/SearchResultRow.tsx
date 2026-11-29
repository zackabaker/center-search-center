'use client';

import { useLinkStatus } from 'next/link';
import { HIGHLIGHT_STOPWORDS } from '@/lib/stopwords';

// One look for every list of search results (owner direction, 2026-11-29):
// the keyword-search row — a ruled list, the title large in the serif, the
// passage in the serif with the searched words marked. Meaning search, the
// full-text "deeper matches" and the AI page's passages all use it.

export const RESULT_LIST = 'border-t border-gray-900 dark:border-gray-200';
export const RESULT_ROW =
  'group block py-5 border-b border-gray-200 dark:border-gray-700 active:bg-gray-50 dark:active:bg-gray-800/60 transition-colors';
export const RESULT_META = 'flex items-center gap-2 mb-1.5 flex-wrap';
export const RESULT_TAG =
  'text-[11px] px-2 py-0.5 rounded-full whitespace-nowrap bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300';
export const RESULT_TITLE =
  'font-serif text-[1.375rem] leading-[1.2] font-medium text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors mb-2 break-words';
export const RESULT_TEXT =
  'font-serif text-[1.0625rem] text-gray-700 dark:text-gray-300 leading-[1.5] break-words mb-2.5';
export const MARK =
  'bg-yellow-200 text-yellow-900 dark:bg-yellow-500/30 dark:text-yellow-200 rounded-sm px-0.5 font-semibold';

/** Mark the searched words in a title or passage: the whole phrase first, then
 *  each word that isn't a stopword. With `prefix`, a word also marks longer
 *  forms of itself ("scapegoat" marks "scapegoating") — used where the passages
 *  were found by meaning, so exact word forms rarely match. */
export function highlight(text: string, query: string, { prefix = false } = {}) {
  let clean = query.replace(/"/g, '').replace(/\b(AND|OR|NOT)\b/gi, '').trim();
  if (prefix) clean = clean.replace(/[^\p{L}\p{N}'’\s-]+/gu, ' ').trim();
  if (!clean) return text;
  const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const words = clean.split(/\s+/).filter(Boolean);
  const alts: string[] = [];
  if (words.length > 1) alts.push(words.map(esc).join('\\s+'));
  for (const w of words) if (!HIGHLIGHT_STOPWORDS.has(w.toLowerCase()) && (!prefix || w.length >= 3)) alts.push(esc(w));
  if (alts.length === 0) {
    if (prefix) return text;
    alts.push(...words.map(esc));
  }
  const alt = alts.join('|');
  const regex = new RegExp(prefix ? `\\b((?:${alt})\\w*)` : `\\b(${alt})\\b`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, i) => (i % 2 === 1 ? <mark key={i} className={MARK}>{part}</mark> : part));
}

/** "Open →" inside a result Link, showing a pending state on tap so a slow
 *  post page never looks like a frozen screen. A button on phones, quiet text
 *  on desktop (owner direction, 2026-11-17). */
export function ResultOpen({ label = 'Open' }: { label?: string }) {
  const { pending } = useLinkStatus();
  return (
    <span className={`inline-flex items-center justify-center gap-1.5 flex-shrink-0 transition-colors min-h-10 px-4 text-sm font-semibold rounded-sm border sm:min-h-0 sm:px-0 sm:text-xs sm:font-medium sm:border-0 ${
      pending
        ? 'border-blue-600 dark:border-blue-400 text-blue-600 dark:text-blue-400'
        : 'border-gray-900 dark:border-gray-200 text-gray-900 dark:text-gray-100 sm:text-gray-400 sm:dark:text-gray-500 group-hover:text-blue-600 dark:group-hover:text-blue-400'
    }`}>
      {pending ? (
        <>
          <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
            <path className="opacity-90" fill="currentColor" d="M12 2a10 10 0 0110 10h-3a7 7 0 00-7-7V2z" />
          </svg>
          Opening…
        </>
      ) : (
        <>{label}<span aria-hidden> →</span></>
      )}
    </span>
  );
}
