'use client';

import { copyText } from '@/lib/answer-reading';
import { logAction } from '@/lib/log-action';

import { useRef, useState } from 'react';
import { answerText, type AnswerRecord } from '@/lib/answer-record';

export default function ShareAnswer({ question, content, studyNote }: AnswerRecord) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [manual, setManual] = useState('');
  const [native, setNative] = useState(false);
  const [offline, setOffline] = useState(false);
  const preview = process.env.NODE_ENV === 'development';
  const text = answerText({ question, content, studyNote }, 'https://center.study');
  const button = 'min-h-11 px-4 text-sm font-medium rounded-lg border border-[var(--hairline)] hover:underline';

  async function copy(value: string, kind: 'copy-answer' | 'copy-link') {
    if (await copyText(value)) {
      logAction(kind);
      setNotice(kind === 'copy-answer' ? 'Answer copied' : 'Link copied');
      setManual('');
    } else {
      setManual(value);
      setNotice('Select and copy the text below.');
    }
  }

  async function share(useNative: boolean) {
    if (useNative && (preview || offline)) {
      // A localhost URL is useless on another phone. Share the text and
      // public source links instead, directly inside the user's gesture.
      try {
        await navigator.share({ title: question, text });
        logAction('native');
      } catch (error) {
        if ((error as Error).name !== 'AbortError') {
          setManual(text);
          setNotice('Select and copy the answer below.');
        }
      }
      return;
    }
    setNotice('');
    setManual('');
    setBusy(true);
    try {
      let url = link;
      if (!url) {
        const res = await fetch('/api/share-answer', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question, content, studyNote }),
        });
        if (!res.ok) throw new Error();
        url = location.origin + (await res.json()).path;
        setLink(url);
        logAction('link');
      }
      if (useNative) {
        try {
          await navigator.share({ title: question, url });
          logAction('native');
          return;
        } catch (error) {
          if ((error as Error).name === 'AbortError') return;
          // A slow link request can outlast mobile Safari's share gesture.
        }
      }
      await copy(url, 'copy-link');
    } catch {
      logAction('share-failed');
      setManual(text);
      setOffline(true);
      setNotice('Couldn’t create a link. Copy the full answer and its citations below.');
    } finally { setBusy(false); }
  }

  return (
    <>
      <button type="button" onClick={() => {
        logAction('share');
        setNative(typeof navigator.share === 'function');
        setOffline(navigator.onLine === false);
        setNotice(''); setManual(''); dialog.current?.showModal();
      }} className="inline-flex gap-2 items-center min-h-11 px-4 text-sm font-semibold rounded-lg bg-[var(--accent)] text-[var(--background)] hover:opacity-90">
        <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
          <path d="M12 15V3m-5 5 5-5 5 5M5 11H3v10h18V11h-2" />
        </svg>
        Share answer
      </button>
      <dialog ref={dialog} aria-label="Share answer" className="m-auto w-[calc(100%-2rem)] max-w-md bg-[var(--background)] text-[var(--foreground)] p-5 backdrop:bg-black/40 rounded-xl">
        <div className="flex justify-between items-center gap-2">
          <h2 className="text-2xl font-serif">Share answer</h2>
          <button type="button" aria-label="Close" className="size-11 text-xl" onClick={() => dialog.current?.close()}>×</button>
        </div>
        <p className="mt-3 font-serif text-lg leading-snug line-clamp-3 break-words">{question}</p>
        <p className="my-4 text-sm text-[var(--ink-2)]">
          {offline ? 'Link sharing is unavailable. You can still copy this answer with its citations.'
            : preview ? 'Preview links work only on this device while the local server runs. Copy the answer to send it to someone else.'
            : 'Anyone with the link can read this question and answer for one year.'}
          {' '}Only this question and its full answer are included.
        </p>
        <div className="flex flex-wrap gap-2">
          {native && <button className={button} disabled={busy} onClick={() => share(true)}>{preview || offline ? 'Share text…' : 'Share…'}</button>}
          <button className={button} disabled={busy} onClick={() => copy(text, 'copy-answer')}>Copy answer</button>
          {!offline && <button className={button} disabled={busy} onClick={() => share(false)}>{preview ? 'Copy preview link' : 'Copy link'}</button>}
        </div>
        <p className="text-sm mt-3 text-[var(--accent)]" role="status">{busy ? 'Creating link…' : notice}</p>
        {(manual || link) && <textarea aria-label="Shared content" readOnly value={manual || link} rows={manual ? 4 : 2} onFocus={e => e.target.select()} className="p-2 text-sm w-full mt-2 border border-[var(--hairline)]" />}
      </dialog>
    </>
  );
}
