'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { usePreview } from './PassageReader';
import { IDIOMS_EVENT, isSaved, rememberPassage, saveIdiom } from '@/lib/idioms';
import { excerptText, copyText } from '@/lib/answer-reading';
import { fetchAccount, signedInHint } from '@/lib/account-client';
import { ANSWERS_CHANGED, readSavedAnswers, sameAnswer, toggleSavedAnswer, type AnswerRecord } from '@/lib/answer-record';
import type { KeptAnswer } from '@/lib/tutor/kept';

export function BookmarkAnswer({ question, content }: AnswerRecord) {
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    const sync = () => setSaved(readSavedAnswers().some(a => sameAnswer(a, { question, content })));
    sync();
    window.addEventListener(ANSWERS_CHANGED, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ANSWERS_CHANGED, sync);
      window.removeEventListener('storage', sync);
    };
  }, [question, content]);
  return (
    <>
      <button type="button" aria-pressed={saved} onClick={() => {
        const ok = toggleSavedAnswer({ question, content });
        setMessage(ok ? saved ? 'Removed from My Study.' : 'Saved in this browser.' : 'Unable to save in this browser. Try downloading the answer.');
      }} className="inline-flex items-center gap-2 px-3 min-h-11 text-sm font-medium border border-[var(--hairline)] text-[var(--accent)] hover:border-current">
        <svg width="14" height="18" viewBox="0 0 14 18" aria-hidden fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.4"><path d="M1 1h12v15l-6-4-6 4z" /></svg>
        {saved ? 'Saved' : 'Save'}
      </button>
      {message && <span role="status" className="order-last w-full text-sm text-[var(--ink-2)]">
        {message}{' '}{saved && <Link href="/my-study?tab=questions" className="underline underline-offset-4">My Study →</Link>}
      </span>}
    </>
  );
}

export type TutorDetails = {
  sources: KeptAnswer['sources'];
  whole: KeptAnswer['whole'];
  kept?: string;
  archived?: number;
  check?: { quotes: number; badLinks: string[]; badQuotes: unknown[] };
  cost?: number;
};

// Keep the tutor's owner tools out of public answer snapshots. The API also
// checks the signed-in owner independently on every mutation.
export function TutorControls({ question, content, details }: AnswerRecord & { details: TutorDetails }) {
  const [owner, setOwner] = useState(false);
  const [id, setId] = useState(details.kept);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (signedInHint()) fetchAccount().then(account => setOwner(!!account.user?.owner));
  }, []);
  if (!owner) return null;
  async function toggle() {
    setBusy(true);
    setError(false);
    try {
      const r = await fetch('/api/tutor/kept', {
        method: id ? 'DELETE' : 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(id ? { id } : { q: question, a: content, sources: details.sources, whole: details.whole }),
      });
      if (!r.ok) throw Error();
      setId(id ? undefined : (await r.json()).kept.id);
    } catch { setError(true); } finally { setBusy(false); }
  }
  const { cost, archived, check } = details;
  return (
    <details className="text-[13px] my-3 text-[var(--ink-2)]">
      <summary className="cursor-pointer">Owner review</summary>
      {!!archived && <p>Reused from {new Date(archived).toLocaleDateString()}.</p>}
      {check && <p>{check.quotes} quotations checked · {check.badQuotes.length} unmatched · {check.badLinks.length} broken links</p>}
      {cost !== undefined && <p>Generation cost ${cost.toFixed(2)}</p>}
      <button type="button" disabled={busy} onClick={toggle} className="min-h-11 underline">{id ? 'Stop serving this answer' : 'Keep this answer for future readers'}</button>
      {id && <Link className="ml-4 underline" href={'/oracle/a/' + id}>Open prepared answer</Link>}
      {error && <p role="alert">Couldn’t update the prepared answer.</p>}
    </details>
  );
}

function subscribePassages(refresh: () => void) {
  const events = [IDIOMS_EVENT, IDIOMS_EVENT + '-applied', 'storage'];
  for (const event of events) window.addEventListener(event, refresh);
  return () => { for (const event of events) window.removeEventListener(event, refresh); };
}

type Passage = { slug: string; title: string; source: string; text: string; anchor: string };

export function ExcerptControls({ passage, query, href }: { passage: Passage; query: string; href: string }) {
  const { slug, text, title, source, anchor } = passage;
  const preview = usePreview();
  const saved = useSyncExternalStore(subscribePassages, () => isSaved(slug, text), () => false);
  const [failed, setFailed] = useState(false);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'manual'>('idle');
  useEffect(() => {
    if (copyState !== 'copied') return;
    const timer = window.setTimeout(() => setCopyState('idle'), 2200);
    return () => window.clearTimeout(timer);
  }, [copyState]);
  const action = 'inline-flex min-w-11 items-center justify-center min-h-11 text-sm font-medium hover:underline underline-offset-4';
  return (
    <>
      <div className="flex items-center flex-wrap justify-between sm:justify-start gap-x-2 sm:gap-x-6 text-[var(--accent)] pt-1">
        <button type="button" className={action} aria-label="Read in context"
          onClick={() => preview({ ...passage, query })}>
          <span className="sm:hidden">Context</span><span className="hidden sm:inline">Read in context</span>
        </button>
        <Link href={href} aria-label="Open source" className={action} onClick={() => rememberPassage(slug, text)}>
          <span className="sm:hidden">Source →</span><span className="hidden sm:inline">Open source →</span>
        </Link>
        <button type="button" className={action} title="Copy the quotation with its citation"
          onClick={async () => setCopyState(await copyText(excerptText(passage)) ? 'copied' : 'manual')}>
          <span aria-live="polite">{copyState === 'copied' ? 'Copied' : 'Copy'}</span>
        </button>
        <button type="button" className={action + ' disabled:text-[var(--ink-2)]'} disabled={saved}
          aria-label={saved ? 'Saved passage' : 'Save passage'} onClick={() => {
            saveIdiom({ slug, text, title, source, anchor });
            setFailed(!isSaved(slug, text));
          }}>
          {saved ? 'Saved ✓' : <>Save<span className="hidden sm:inline">&nbsp;passage</span></>}
        </button>
      </div>
      {failed && !saved && <p className="text-sm" role="status">Couldn’t save in this browser.</p>}
      {copyState === 'manual' && (
        <label className="block text-sm text-[var(--ink-2)]">
          Select and copy the quotation and citation.
          <textarea readOnly value={excerptText(passage)} rows={4} onFocus={e => e.target.select()}
            className="mt-2 w-full border border-[var(--hairline)] p-2 text-base bg-transparent" />
        </label>
      )}
    </>
  );
}
