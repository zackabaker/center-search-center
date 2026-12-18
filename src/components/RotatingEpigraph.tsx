'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import quotes from '@/data/epigraphs.json';
import { rememberPassage } from '@/lib/idioms';

const key = 'csc-epigraph-seen-v1';
function remember(n: number) {
  try { localStorage.setItem(key, String(n)); } catch { /* paging still works */ }
}

// The sequence leads with recent essays, interleaved with earlier writing.
// Advance once when the reader returns. Avoid moving a quotation mid-read.
export default function RotatingEpigraph() {
  const [index,setIndex] = useState(0);
  const [auto,setAuto] = useState(false);
  const visited = useRef(false);
  useEffect(() => {
    const nextVisit = () => {
      let n = 0;
      try {
        const previous = localStorage.getItem(key);
        if (previous && /^\d{1,4}$/.test(previous)) n = (Number(previous)+1) % quotes.length;
      } catch {}
      setIndex(n);
      remember(n);
    };
    if (!visited.current) { visited.current = true; nextVisit(); }
    const show = (e: PageTransitionEvent) => { if (e.persisted) nextVisit(); };
    window.addEventListener('pageshow', show);
    return () => window.removeEventListener('pageshow',show);
  },[]);
  useEffect(() => {
    if (!auto) return;
    const timer = window.setTimeout(() => {
      const n = (index+1)%quotes.length;
      remember(n);
      setIndex(n);
    }, 12500);
    return () => window.clearTimeout(timer);
  },[index,auto]);
  const turn = (direction: number) => {
    const n = (index + direction + quotes.length)%quotes.length;
    setAuto(false); setIndex(n); remember(n);
  };
  const quote = quotes[index];
  return <div className="epigraph" aria-label="Quotations from the archive" role="region">
    <div aria-live={auto?'off':'polite'}>
      <Link href={'/post/'+quote.slug+'?hl='+quote.anchor+'#'+quote.anchor} onClick={()=>rememberPassage(quote.slug,quote.text)}>
        <blockquote>“{quote.text}”</blockquote>
        <p className="epigraph-source">{quote.author} <span>·</span> <em>{quote.title}</em> {quote.year && ' ('+quote.year+')'} ↗</p>
      </Link>
    </div>
    <div className="epigraph-controls">
      <button type="button" aria-label="Previous quote" onClick={()=>turn(-1)}>←</button>
      <button type="button" aria-label={auto?'Pause quotes':'Play quotes'} title={auto?'Pause quotes':'Play quotes'} onClick={()=>setAuto(!auto)}>
        <svg width="10" height="11" viewBox="0 0 12 14" aria-hidden="true" fill="currentColor"><path d={auto?'M1 1h3v12H1zm7 0h3v12H8z':'M1 1l10 6L1 13Z'}/></svg>
      </button>
      <button type="button" aria-label="Next quote" onClick={()=>turn(1)}>→</button>
      <span className="tabular-nums text-[13px]">{index+1} / {quotes.length}</span>
      <Link className="ml-5 py-3 text-[13px] hover:underline" href="/daily-quote">Daily quote</Link>
    </div>
  </div>;
}
