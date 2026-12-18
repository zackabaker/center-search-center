'use client';

import { logAction } from '@/lib/log-action';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ANSWERS_CHANGED, readHistory, readSavedAnswers, writeHistory, type HistoryItem } from '@/lib/answer-record';
import AnswerSnapshot from '@/app/ask/AnswerSnapshot';

export default function History() {
  const [items, setItems] = useState<HistoryItem[]>();
  const [query, setQuery] = useState('');
  const [error, setError] = useState(false);
  const [clear, setClear] = useState(false);
  const params = useSearchParams();
  const saved = params.get('saved');
  const id = saved ?? params.get('id');
  useEffect(() => {
    const refresh = () => setItems(saved ? readSavedAnswers() : readHistory());
    refresh();
    // Removing a bookmark must not close a copy that is being read.
    if (!id) window.addEventListener(ANSWERS_CHANGED, refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      window.removeEventListener(ANSWERS_CHANGED, refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, [saved, id]);
  const entry = items?.find(e => String(e.ts) === id);
  const opened = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (entry && opened.current !== entry.ts) logAction('history');
    opened.current = entry?.ts;
  }, [entry]);
  const q = query.trim().toLowerCase();
  const matches = items?.filter(e => (e.question + ' ' + e.content).toLowerCase().includes(q));

  function update(next: HistoryItem[]) {
    if (!writeHistory(next)) { setError(true); return; }
    setItems(next);
    setClear(false);
    setError(false);
  }

  if (id) {
    if (entry) return <AnswerSnapshot key={id} initial={{ ...entry, origin: saved ? 'bookmark' : 'history' }} />;
    return (
      <main className="w-full max-w-3xl mx-auto px-4 py-8">
        <Link className="text-[var(--accent)]" href="/my-study?tab=questions">← My Study</Link>
        <p className="mt-6">{items ? 'This answer is no longer saved in this browser.' : 'Loading…'}</p>
      </main>
    );
  }

  return (
    <main className="w-full max-w-3xl mx-auto px-4 pt-8 pb-28 [overflow-wrap:anywhere]">
      <div className="flex justify-between items-center mb-6 text-sm text-[var(--accent)]">
        <Link href="/my-study?tab=questions">← My Study</Link>
        <Link href="/search">Search the archive →</Link>
      </div>
      <h1 className="text-3xl font-serif">Past questions</h1>
      <p className="text-sm text-[var(--ink-2)] mt-2 mb-5">Your last 50 completed AI answers on this browser. Open one to reread or share it.</p>
      {!!items?.length && <input type="search" value={query} onChange={e => setQuery(e.target.value)} aria-label="Search past questions and answers" placeholder="Search questions and answers" className="min-h-12 w-full px-3 text-base bg-transparent border border-[var(--hairline)] mb-4" />}
      {matches?.map(e => (
        <div key={e.ts} className="flex items-center border-b border-[var(--hairline)]">
          <Link className="flex-1 min-w-0 py-4 group" href={'/past-questions?id=' + e.ts}>
            <time className="text-xs text-[var(--ink-2)]">{new Date(e.ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</time>
            <h2 className="font-serif text-xl leading-snug group-hover:text-[var(--accent)]">{e.question}</h2>
            <p className="text-sm mt-1 text-[var(--ink-2)] line-clamp-2">{e.content.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*#]/g, '')}</p>
          </Link>
          <button title="Remove from past questions" aria-label={'Remove ' + e.question} className="size-11 text-lg text-[var(--ink-2)]" onClick={() => update(readHistory().filter(item => item.ts !== e.ts))}>×</button>
        </div>
      ))}
      {matches?.length === 0 && <p>{items?.length ? 'No matching answers.' : 'No saved answers yet.'}</p>}
      {!!items?.length && <div className="mt-6 flex flex-wrap items-center gap-4 text-sm">
        {clear ? <>
          <span>Clear past questions on this browser?</span>
          <button className="min-h-11 underline" onClick={() => setClear(false)}>Cancel</button>
          <button className="min-h-11 underline" onClick={() => update([])}>Clear all</button>
        </> : <button className="min-h-11 text-[var(--ink-2)] underline" onClick={() => setClear(true)}>Clear history</button>}
      </div>}
      {error && <p role="alert">Couldn’t update this browser’s history.</p>}
    </main>
  );
}
