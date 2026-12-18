'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { TalkBlock } from '@/lib/talk-edits';

// The owner's editor for the talk: every paragraph and heading as a text box,
// in the talk's order, with the slides and figures shown as markers between
// them. Save keeps a private draft; Publish makes the public talk match it.

function Box({ value, onChange, heading }: { value: string; onChange: (v: string) => void; heading: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);
  return (
    <textarea
      ref={ref}
      value={value}
      rows={1}
      onChange={(e) => onChange(e.target.value)}
      spellCheck
      className={`block w-full resize-none rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-gray-600 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 ${
        heading ? 'text-xl font-bold' : 'font-serif text-[17px] leading-relaxed'
      }`}
    />
  );
}

export default function TalkEditor({ blocks, saved, published, talkPath }: { blocks: TalkBlock[]; saved: Record<string, string>; published: Record<string, string>; talkPath: string }) {
  const original = useMemo(() => Object.fromEntries(blocks.filter((b) => b.kind !== 'marker').map((b) => [b.id, b.text])), [blocks]);
  const [live, setLive] = useState<Record<string, string>>(saved); // the saved draft
  const [pub, setPub] = useState<Record<string, string>>(published); // what the public page shows now
  const [text, setText] = useState<Record<string, string>>(() => ({ ...original, ...saved }));
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'published' | 'error'>('idle');
  const [error, setError] = useState('');

  const shown = (id: string) => live[id] ?? original[id];
  const changed = Object.keys(original).filter((id) => text[id].trim() !== shown(id));

  useEffect(() => {
    if (changed.length === 0) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [changed.length]);

  // Paragraphs where the saved draft and the public talk differ.
  const ahead = Object.keys(original).filter((id) => (live[id] ?? original[id]) !== (pub[id] ?? original[id])).length;
  const hasPublic = Object.keys(pub).length > 0;

  const send = async (body: object, then: () => void, label: 'published') => {
    setState('saving');
    setError('');
    try {
      const res = await fetch('/api/talk-edits', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error(res.status === 403 ? 'You’re signed out. Sign in again, then try again.' : `That didn’t go through (${res.status}). Try again.`);
      then();
      setState(label);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That didn’t go through. Try again.');
      setState('error');
    }
  };
  const publish = () => {
    if (window.confirm(`Publish the draft? The public talk will change in ${ahead} ${ahead === 1 ? 'place' : 'places'}.`)) void send({ publish: true }, () => setPub(live), 'published');
  };
  const unpublish = () => {
    if (window.confirm('Show the original transcript on the public page? Your draft is kept.')) void send({ unpublish: true }, () => setPub({}), 'published');
  };

  const save = async () => {
    setState('saving');
    setError('');
    try {
      const edits = Object.fromEntries(changed.map((id) => [id, text[id].trim() === original[id] ? null : text[id].trim()]));
      const res = await fetch('/api/talk-edits', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ edits }) });
      if (!res.ok) throw new Error(res.status === 403 ? 'You’re signed out. Sign in again, then save.' : `Couldn’t save (${res.status}). Your text is still here; try again.`);
      setLive((prev) => {
        const next = { ...prev };
        for (const [id, v] of Object.entries(edits)) {
          if (v === null) delete next[id];
          else next[id] = v;
        }
        return next;
      });
      setState('saved');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t save. Your text is still here; try again.');
      setState('error');
    }
  };

  return (
    <>
      <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
        Each box is one paragraph or heading of the talk. Save keeps a private draft; nothing public changes until you publish. A blank line inside a box starts a new paragraph; an empty box removes it.
        Links look like <code>[words](#1)</code>: change the words freely and keep the brackets to keep the link, or delete the brackets to drop it.
        For a new link write <code>[words](/concepts/the-center)</code>{' '}or a full web address. <code>*italic*</code>{' '}and <code>**bold**</code>{' '}work.
        Slides, figures, quoted passages and the list are fixed here.
      </p>

      <div className="sticky top-0 z-20 -mx-4 mt-4 flex flex-wrap items-center gap-3 border-b border-gray-200 bg-[var(--paper,#fff)] px-4 py-3 dark:border-gray-800 dark:bg-gray-950">
        <button
          type="button"
          onClick={save}
          disabled={changed.length === 0 || state === 'saving'}
          className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-40 dark:bg-gray-100 dark:text-gray-900"
        >
          {state === 'saving' ? 'Saving…' : 'Save draft'}
        </button>
        <button
          type="button"
          onClick={publish}
          disabled={changed.length > 0 || ahead === 0 || state === 'saving'}
          className="rounded-md border border-gray-400 px-4 py-2 text-sm font-medium text-gray-900 disabled:opacity-40 dark:border-gray-600 dark:text-gray-100"
        >
          Publish
        </button>
        <span className="text-sm text-gray-600 dark:text-gray-400" role="status">
          {error
            ? <span className="text-rose-700 dark:text-rose-300">{error}</span>
            : changed.length > 0
              ? `${changed.length} unsaved ${changed.length === 1 ? 'change' : 'changes'}`
              : state === 'published' ? (hasPublic ? 'Published. The public talk matches your draft.' : 'The public talk shows the original transcript.')
              : ahead > 0 ? `Draft saved. It differs from the public talk in ${ahead} ${ahead === 1 ? 'place' : 'places'}.`
              : 'The public talk matches your draft.'}
        </span>
        <span className="ml-auto flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
          {hasPublic && <button type="button" onClick={unpublish} className="underline">Show the original publicly</button>}
          <a href={`${talkPath}/preview`} target="_blank" rel="noreferrer" className="underline">Preview the draft</a>
          <a href={talkPath} target="_blank" rel="noreferrer" className="underline">Public talk</a>
        </span>
      </div>

      <div className="mt-6 space-y-4">
        {blocks.map((b) => {
          if (b.kind === 'marker') {
            return <p key={b.id} className="border-l-2 border-gray-300 pl-3 text-xs uppercase tracking-wide text-gray-500 dark:border-gray-700 dark:text-gray-400">{b.text}</p>;
          }
          const dirty = text[b.id].trim() !== shown(b.id);
          const differs = text[b.id].trim() !== original[b.id];
          return (
            <div key={b.id} className={b.kind === 'h2' ? 'pt-6' : ''}>
              <Box value={text[b.id]} heading={b.kind === 'h2'} onChange={(v) => { setText((t) => ({ ...t, [b.id]: v })); if (state !== 'idle') setState('idle'); }} />
              {(dirty || differs) && (
                <div className="mt-1 flex gap-4 text-xs text-gray-500 dark:text-gray-400">
                  {dirty && <span className="text-amber-700 dark:text-amber-300">Not saved yet</span>}
                  {!dirty && differs && <span>Edited</span>}
                  {dirty && <button type="button" className="underline" onClick={() => setText((t) => ({ ...t, [b.id]: shown(b.id) }))}>Undo</button>}
                  {differs && <button type="button" className="underline" onClick={() => setText((t) => ({ ...t, [b.id]: original[b.id] }))}>Restore the original</button>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
