'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { findConcept, searchHref } from '@/lib/query-shape';
import { loadGuide, type Guide } from '@/lib/search-guide';
import { usePreview } from './PassageReader';

export default function ConceptCard({ query, className = '' }: { query: string; className?: string }) {
  const base = findConcept(query);
  const [guide, setGuide] = useState<Guide>();
  const preview = usePreview();
  useEffect(() => {
    loadGuide().then(setGuide).catch(() => {});
  }, []);
  const name = (s: string) => s.trim().toLowerCase().replace(/^the /, '').replace(/[-–—]/g, ' ');
  const term = guide?.terms?.find(t => !t.concept && name(t.term) === name(query));
  const concept = term ? { slug: term.slug, title: term.term } : base;
  if (!concept) return null;
  const { slug } = concept;
  const entry = term?.quote && term.title && term.source
    ? { quote: term.quote, title: term.title, source: term.source, author: '' }
    : guide?.concepts.find(c => c.slug === slug);
  return <section className={'py-4 border-b border-[var(--hairline)] ' + className}>
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="font-serif text-2xl">{concept.title}</h2>
      <Link className="text-sm font-medium underline underline-offset-4" href={'/concepts/' + slug}>Key passages →</Link>
    </div>
    {entry && <>
      <blockquote className="mt-2 font-serif text-lg leading-snug line-clamp-5">{entry.quote}</blockquote>
      <button className="text-left text-sm min-h-11 mt-1 underline underline-offset-4" onClick={() =>
        preview({ slug: entry.source, title: entry.title, text: entry.quote, query })}>
        {entry.author && entry.author + ', '}<i>{entry.title}</i>
      </button>
    </>}
  </section>;
}

type Hit = { title: string; slug: string; snippet: string; source: string };

function subject(hit: Hit) {
  if (/anti-?christ|apocalyp|eschatolog/i.test(hit.snippet)) return 'Apocalypse';
  if (/competition|start-?up|zero to one/i.test(hit.snippet)) return 'Competition';
  if (/parrhesia|political correct|free speech/i.test(hit.snippet)) return 'Speech';
  return findConcept(hit.title)?.title ?? findConcept(hit.snippet)?.title ?? 'Other mentions';
}

// Group only actual mentions. A text about a person is not necessarily by them.
export function Mentions({ term, compact = false }: { term: string; compact?: boolean }) {
  const [data, setData] = useState<{ q: string; hits: Hit[] }>();
  const preview = usePreview();
  const enabled = compact || /^(?:(?:peter )?thiel|(?:ren[eé] )?girard|(?:eric )?gans|(?:adam )?katz|(?:dennis )?bouvard|(?:carl )?schmitt|(?:anna )?wierzbicka)$/i.test(term);
  useEffect(() => {
    if (!enabled || term.length < 4) return;
    const ctl = new AbortController();
    const timer = setTimeout(() => {
      fetch('/api/grep?archives=0&q=' + encodeURIComponent(term), { signal: ctl.signal })
        .then(r => { if (!r.ok) throw Error(); return r.json(); })
        .then(({ posts }: { posts: Hit[] }) => {
          if (!ctl.signal.aborted) setData({ q: term, hits: posts.filter(h => !['twitter','reddit'].includes(h.source)) });
        }).catch(() => {});
    }, compact ? 0 : 300);
    return () => { clearTimeout(timer); ctl.abort(); };
  }, [term, enabled, compact]);
  const hits = data?.q === term ? data.hits : [];
  if (!enabled || (!compact && !hits.length)) return null;
  const groups = new Map<string, Hit[]>();
  for (const h of hits.slice(0, compact ? 1 : 12)) {
    const label = compact ? '' : subject(h);
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label)!.push(h);
  }
  return <section className="min-w-0 py-3">
    <h3 className="text-sm font-medium">{compact ? <Link className="underline underline-offset-4" href={searchHref(term, 'exact')}>{term} →</Link> : 'Selected mentions by subject'}</h3>
    {[...groups].map(([label, texts]) => <div key={label} className="sm:flex gap-3 mt-1">
      {label && <div className="text-xs opacity-70 sm:w-32 shrink-0 pt-3">{label}</div>}
      <div>{texts.map(h => <button key={h.slug} className="block text-left min-h-11 py-2 font-serif hover:underline"
        onClick={() => preview({ ...h, text: h.snippet, query: term })}>
        {compact ? <>
          <span className="sm:hidden text-sm underline underline-offset-4">Preview passage</span>
          <span className="hidden sm:line-clamp-3">{h.snippet}</span>
        </> : h.title + ' ↗'}
      </button>)}</div>
    </div>)}
  </section>;
}
