'use client';

import { useEffect, useRef, useState } from 'react';
import Markdown from '@/app/oracle/Markdown';
import { signInUrl } from '@/lib/account-client';
import { passageMessage, readPassageAnswer, type PassageTurn } from '@/lib/reader-answer';
import type { ReadingContext } from '@/lib/reader-context';

export interface SelectionSource {
  title: string;
  author: string;
  slug: string;
  anchor: string;
  text: string;
}

export default function PassageStudy({ source, start, close }: {
  source: SelectionSource; start: 'ask' | 'explain'; close: () => void;
}) {
  const panel = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const session = useRef<AbortController | null>(null);
  const history = useRef<PassageTurn[]>([]);
  const [context, setContext] = useState<ReadingContext | null>(null);
  const [draft, setDraft] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [earlier, setEarlier] = useState<{ question: string; answer: string }[]>([]);
  const [error, setError] = useState('');
  const [login, setLogin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState(false);
  const { text, anchor, slug, title, author } = source;
  const href = '/post/' + slug + '#' + anchor;

  async function consult(prompt: string, ask: boolean) {
    session.current?.abort();
    const controller = new AbortController();
    session.current = controller;
    const { signal } = controller;
    if (answer) setEarlier(prev => [...prev, { question, answer }].slice(-3));
    setBusy(true);
    setAsked(ask);
    setAnswer('');
    setError('');
    setLogin(false);
    setQuestion(prompt);
    scroll.current?.scrollTo({ top: 0, behavior: 'instant' });
    const post = (url: string, data: unknown) => fetch(url, {
      method: 'POST', signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    });
    try {
      const result = await post('/api/reading-context', { slug, anchor, text, question: prompt });
      if (!result.ok) {
        setError('Couldn’t locate this selection. Try a shorter phrase within one paragraph.');
        return;
      }
      const lookup: ReadingContext = await result.json();
      if (signal.aborted) return;
      setContext(lookup);
      if (!ask || !lookup.live) return;
      const message = passageMessage(title + ' by ' + author, href, text, lookup.context, prompt);
      const response = await post('/api/tutor/chat', { message, passage: true, history: history.current });
      if (!response.ok || !response.body) {
        const failure = await response.json().catch(() => null);
        if (failure?.code === 'signin') setLogin(true);
        setError(failure?.error || 'Live answers are unavailable. You can still explore the notes below.');
        return;
      }
      const finished = await readPassageAnswer(response.body, part => {
        if (!signal.aborted) setAnswer(part);
      });
      history.current = [...history.current,
        { role: 'user', content: message }, { role: 'assistant', content: finished },
      ].slice(-6) as PassageTurn[];
    } catch (failure) {
      if (!signal.aborted) {
        setError(failure instanceof Error && failure.message === 'Unverified source'
          ? 'A source in the AI answer couldn’t be verified. The archive material is still available below.'
          : 'The connection was interrupted. Try again.');
        setAnswer('');
      }
    } finally {
      if (!signal.aborted) setBusy(false);
    }
  }

  useEffect(() => {
    const sheet = panel.current!;
    const small = window.matchMedia('(max-width: 1239px)');
    const root = document.documentElement;
    const prior = root.style.overflowY;
    const viewport = window.visualViewport;
    // On mobile the virtual keyboard often changes the visual viewport
    // without changing the height used by fixed-position elements.
    const fit = () => {
      if (small.matches && viewport) {
        const bottom = Math.max(0, window.innerHeight - viewport.offsetTop - viewport.height);
        sheet.style.bottom = bottom + 'px';
        sheet.style.maxHeight = Math.min(window.innerHeight * 0.82, viewport.height - 12) + 'px';
      } else {
        sheet.style.removeProperty('bottom');
        sheet.style.removeProperty('max-height');
      }
    };
    const nested=!!sheet.parentElement?.closest('dialog');
    const position = () => {
      if (sheet.open) sheet.close();
      root.style.overflowY = small.matches ? 'hidden' : prior;
      if (small.matches || nested) sheet.showModal();
      else sheet.show();
      fit();
    };
    position();
    viewport?.addEventListener('resize', fit);
    viewport?.addEventListener('scroll', fit);
    small.addEventListener('change', position);
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape' && !small.matches && !nested) close();
    }
    document.addEventListener('keydown', escape);
    if (start === 'ask') input.current?.focus({ preventScroll: true });
    // Strict mode mounts twice in development. Avoid starting a paid request
    // until the active panel is known to have survived the first cleanup.
    const timer = setTimeout(() => void consult('', start === 'explain'), 0);
    return () => {
      clearTimeout(timer);
      session.current?.abort();
      viewport?.removeEventListener('resize', fit);
      viewport?.removeEventListener('scroll', fit);
      small.removeEventListener('change', position);
      document.removeEventListener('keydown', escape);
      root.style.overflowY = prior;
      sheet.close();
    };
    // The selection is immutable for this instance. A new selection remounts it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <dialog ref={panel} data-reader-panel aria-label="Study this passage"
    onCancel={e => { e.stopPropagation(); e.preventDefault(); close(); }}
    onClick={e => { if (e.target === e.currentTarget && e.clientY < e.currentTarget.getBoundingClientRect().top) close(); }}>
    <div className="reader-panel-top">
      <span>Study this passage</span>
      <button aria-label="Close passage study" onClick={close}>×</button>
    </div>
    <div className="reader-panel-body" ref={scroll}>
      <blockquote className="reader-selection">{text}</blockquote>
      {earlier.length > 0 && <details className="mb-3">
        <summary>Earlier in this conversation</summary>
        {earlier.map((turn, i) => <div key={i}>
          <p className="my-2 font-medium">{turn.question || 'Explain this passage'}</p>
          <Markdown text={turn.answer} archiveOnly />
        </div>)}
      </details>}
      {question && <p className="my-3 font-semibold">{question}</p>}
      <div role="status">
        {busy && !answer && <p className="mb-3">{asked && context?.live ? 'Reading the passage…' : 'Finding context…'}</p>}
        {error && <p className="mb-2">{error}</p>}
        {login && <a href={signInUrl(href)} className="underline">Sign in to continue</a>}
      </div>
      {answer && <section><h3>AI answer</h3><Markdown text={answer} archiveOnly /></section>}
      {context && <>
        {!context.live && <p className="text-[var(--ink-2)] text-[13px]">
          Live AI is unavailable here. These notes and passages come from the archive.
        </p>}
        {context.topics.length > 0 && <section>
          <h3>{context.nearby ? 'Concepts in this sentence' : 'Concept notes'}</h3>
          {context.topics.map((topic, index) => <div key={topic.slug} className="mb-3">
            <a href={'/concepts/' + topic.slug} target="_blank" rel="noopener" className="font-medium">{topic.term} ↗</a>
            {topic.intro && <p className="mt-1">{topic.intro}</p>}
            {!index && topic.example && <details className="mt-2">
              <summary>See an example</summary>
              <p className="mt-1">{topic.example}</p>
              {topic.stakes && <p className="mt-2">{topic.stakes}</p>}
            </details>}
          </div>)}
        </section>}
        {context.other && <section>
          <h3>Another passage</h3>
          <blockquote className="font-serif text-base mb-1">{context.other.text}</blockquote>
          <a href={context.other.href} target="_blank" rel="noopener">{context.other.title} ↗</a>
        </section>}
        <details className="my-4" open={!context.topics.length && !context.other && !answer}>
          <summary>Surrounding text</summary>
          <p className="font-serif text-base mt-2">{context.context}</p>
        </details>

      </>}
    </div>
    <form className="reader-panel-form" onSubmit={e => {
      e.preventDefault();
      if (!draft.trim() || busy) return;
      void consult(draft.trim(), true);
      setDraft('');
      input.current?.blur();
    }}>
      <textarea ref={input} aria-label="Question about this passage" maxLength={500} rows={2} value={draft}
        placeholder={context && !context.live ? 'Look up an idea in the archive…' : asked ? 'Ask a follow-up…' : 'Ask about this passage…'}
        onChange={e => setDraft(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }
        }}/>
      <button disabled={busy || !draft.trim()}>{context && !context.live ? 'Look up' : 'Ask'}</button>
    </form>
  </dialog>;
}
