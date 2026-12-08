import Link from 'next/link';
import { passageHref } from '@/lib/archive-map';

export const EYEBROW = 'text-xs font-mono uppercase tracking-widest text-gray-500 dark:text-gray-400';
export const H2 = 'mt-12 mb-1 font-serif text-2xl font-semibold text-gray-900 dark:text-white';
export const NOTE = 'text-sm text-gray-500 dark:text-gray-400';

/** A sentence from a text, linked to the place it comes from. */
export function Sentence({ slug, sentence, title, date }: { slug: string; sentence: string; title?: string; date?: string }) {
  return (
    <blockquote className="mt-1 border-l-2 border-gray-300 dark:border-gray-600 pl-3">
      <p className="font-serif text-[1.02rem] leading-relaxed text-gray-800 dark:text-gray-200">“{sentence}”</p>
      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
        <Link href={passageHref(slug, sentence)} prefetch={false} className="underline hover:text-[var(--accent)]">
          {title ?? 'Read it in the text'}
        </Link>
        {date ? ` · ${date}` : ''}
      </p>
    </blockquote>
  );
}

/** Solid for a relation the text states or names; dashed and faint for one that is only computed. */
export function HowKey() {
  return (
    <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
      <span><svg width="28" height="8" className="inline mr-1.5"><line x1="0" y1="4" x2="28" y2="4" stroke="currentColor" strokeWidth="2" /></svg>stated in a text</span>
      <span><svg width="28" height="8" className="inline mr-1.5"><line x1="0" y1="4" x2="28" y2="4" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 4" opacity="0.6" /></svg>found by similarity only</span>
    </p>
  );
}
