'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { directory } from '@/data/guide/concept-directory';
import { conceptSlugForTitle, explainAction } from '@/lib/query-shape';

export function ShareTerm({ slug, term }: { slug: string; term: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = new URL('/concepts/' + slug, window.location.origin).href;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${term} — Center Study`, url });
        return;
      }
    } catch { return; } // user dismissed the sheet
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };
  return (
    <button
      onClick={share}
      title={`Share “${term}”`}
      aria-label={copied ? 'Link copied' : `Share ${term}`}
      className="grid size-11 shrink-0 place-items-center text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
    >
      {copied ? (
        <span className="text-[13px] text-[var(--accent)]">copied</span>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
        </svg>
      )}
    </button>
  );
}

const normalize = (s: string) => s.toLowerCase().replace(/[-–—]/g, ' ').trim().replace(/\s+/g, ' ');

export default function ConceptDirectory({ entries }: { entries: (typeof directory[number] & { intro: string })[] }) {
  const [query, setQuery] = useState('');
  const q = normalize(query);
  const named = (e: typeof entries[number]) => [e.term, ...e.aliases.map(a => a.term)].some(name => normalize(name).includes(q));
  const filtered = q ? entries.filter(named) : entries;
  const mentions = q ? entries.filter(e => !named(e) && (normalize(e.intro).includes(q) || normalize(e.quote).includes(q))) : [];
  const letters = Array.from(new Set(entries.map(e => e.sortName[0])));
  const action = explainAction(query, conceptSlugForTitle(query));

  function row(e: typeof entries[number], i: number) {
    const letter = e.sortName[0];
    const showQuote = q && !named(e) && !normalize(e.intro).includes(q);
    const aliases = e.aliases.filter(a => normalize(a.term) !== normalize(e.sortName));
    return (
      <div key={e.slug} id={e.slug} className="scroll-mt-20">
        {e.aliases.filter(a => a.slug !== e.slug).map(a => <span key={a.slug} id={a.slug} className="block scroll-mt-20" />)}
        {!q && entries[i - 1]?.sortName[0] !== letter && (
          <h2 id={'letter-' + letter} className="scroll-mt-20 border-b border-current pt-6 pb-1 font-serif text-2xl text-[var(--accent)]">{letter}</h2>
        )}
        <div className="flex items-start border-b border-[var(--hairline)] py-2">
          <Link href={'/concepts/' + e.slug} prefetch={false} className="group flex-1 min-w-0 py-2">
            <h3 className="font-serif text-[22px] leading-tight font-medium group-hover:text-[var(--accent)]">
              {e.term} <span aria-hidden="true" className="text-base text-[var(--accent)]">→</span>
            </h3>
            {aliases.length > 0 && <p className="text-[13px] text-[var(--accent)] mt-1">{aliases.map(a => a.term).join(' · ')}</p>}
            <p className="mt-1 font-serif text-base leading-snug text-[var(--ink-2)] line-clamp-3">{showQuote ? '“' + e.quote + '”' : e.intro}</p>
          </Link>
          <ShareTerm term={e.term} slug={e.slug} />
        </div>
      </div>
    );
  }

  return (
    <>
      <input type="search" value={query} onChange={e => setQuery(e.target.value)}
        placeholder="Find a concept or definition" aria-label="Find a concept or definition"
        className="w-full min-h-12 px-4 border border-[var(--hairline)] bg-transparent text-base focus:outline-[var(--accent)]" />
      {!q ? (
        <nav aria-label="Jump to letter" className="flex flex-wrap mt-3">
          {letters.map(l => <a key={l} href={'#letter-' + l} className="grid place-items-center min-h-10 w-[12.5%] sm:w-[5%] text-sm font-medium hover:underline text-[var(--accent)]">{l}</a>)}
        </nav>
      ) : (
        <Link data-search-action="ux:directory-ai" href={action.href} prefetch={false} className="flex items-center justify-between gap-3 py-3 px-4 border-b border-[var(--hairline)] text-[var(--accent)] hover:underline">
          <span className="truncate font-medium">{action.label}</span><span className="shrink-0 text-sm">Ask AI →</span>
        </Link>
      )}
      {q && !filtered.length && <p role="status" className="pt-5 text-sm text-[var(--ink-2)]">No concept matches that name.</p>}
      {filtered.map(row)}
      {!!mentions.length && <section><h2 className="text-sm font-medium mt-8 mb-2">In other definitions</h2>{mentions.map(row)}</section>}
    </>
  );
}
