'use client';

import { logAction } from '@/lib/log-action';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { loadGuide, suggestions, type Guide, type Suggestion } from '@/lib/search-guide';
import { queryShape, viewForShape, type SearchView } from '@/lib/query-shape';
import { usePreview } from './PassageReader';
import SceneMark from './SceneMark';

export default function SearchBox({ query, change, submit, picked, home, busy, resume, beforeNavigate }: {
  query: string; change: (q: string) => void; submit: (q: string) => void;
  picked?: SearchView | null; home?: boolean; busy?: boolean; resume?: boolean; beforeNavigate?: () => void;
}) {
  const router = useRouter();
  const preview = usePreview();
  const input = useRef<HTMLInputElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const id = useId();
  const [guide, setGuide] = useState<Guide>();
  const [editing, setEditing] = useState(!!resume);
  const [index, setIndex] = useState(-1);
  const mode = picked ?? viewForShape(queryShape(query));
  const options = useMemo(() => suggestions(query, guide, !home), [query, guide, home]);
  const items = editing ? options : [];
  const shown = items.length > 0;
  const current = items[index];
  useEffect(() => {
    if (resume) input.current?.focus({ preventScroll: true });
  }, [resume]);
  // Someone can focus and type into the server-rendered field before React
  // attaches its focus/change listeners. Preserve that input on hydration.
  useEffect(() => {
    const field = input.current;
    if (!field || document.activeElement !== field || field.value === query) return;
    const typed = field.value;
    change(typed);
    loadGuide().then(data => {
      setGuide(data);
      if (document.activeElement === field && field.value === typed) setEditing(true);
    }).catch(() => {});
  }, [change, query]);
  useEffect(() => {
    if (!shown) return;
    const vp = window.visualViewport;
    function size() {
      if (!menu.current || !input.current) return;
      const rect = input.current.getBoundingClientRect();
      const top = vp?.offsetTop ?? 0;
      const nav = document.querySelector('nav[aria-label="Primary"]')?.getBoundingClientRect();
      const viewportEnd = top + (vp?.height ?? innerHeight);
      const space = Math.min(viewportEnd, nav?.height ? nav.top : viewportEnd) - rect.bottom - 18;
      const above = space < 145 && rect.top - top - 48 > space;
      menu.current.style.top = above ? 'auto' : 'calc(100% + 6px)';
      menu.current.style.bottom = above ? 'calc(100% + 6px)' : 'auto';
      menu.current.style.maxHeight = Math.max(60, Math.min(230, above ? rect.top - top - 72 : space)) + 'px';
    }
    size();
    vp?.addEventListener('resize', size);
    vp?.addEventListener('scroll', size);
    window.addEventListener('scroll', size);
    return () => {
      vp?.removeEventListener('resize', size);
      vp?.removeEventListener('scroll', size);
      window.removeEventListener('scroll', size);
    };
  }, [shown]);
  function dismiss() { setEditing(false); setIndex(-1); }
  function choose(item: Suggestion) {
    const choices = { AI: 'suggest-ai', Essay: 'suggest-essay', Concept: 'suggest-concept',
      Passage: 'suggest-passage', Question: 'suggest-question' } as const;
    const action = choices[item.kind as keyof typeof choices];
    if (action) logAction(action);
    dismiss();
    input.current?.blur();
    if (item.passage) preview(item.passage);
    else { beforeNavigate?.(); router.push(item.href); }
  }
  function run() {
    dismiss();
    input.current?.blur();
    submit(query);
  }
  return <div className="relative z-30 text-left">
    <div className="flex items-center border-[1.5px] border-gray-400 focus-within:border-current rounded-xl bg-[var(--background)] shadow-sm">
      {!home && <div className="hidden sm:block ml-3"><SceneMark size={24} spin speed={query ? 7 : 1} /></div>}
      <input ref={input} type="text" role="combobox" aria-label="Search the archive" aria-autocomplete="list"
        aria-controls={shown ? id : undefined} aria-expanded={shown} aria-activedescendant={current ? id + index : undefined}
        autoComplete="off" enterKeyHint="search" placeholder="Search or ask a question…" value={query}
        className="min-w-0 flex-1 px-3 py-4 text-base sm:text-lg outline-none bg-transparent"
        onFocus={() => { if (!guide) loadGuide().then(setGuide).catch(() => {}); }}
        onBlur={dismiss}
        onChange={e => {
          if (!guide) loadGuide().then(setGuide).catch(() => {});
          change(e.target.value);
          setEditing(true);
          setIndex(-1);
        }}
        onKeyDown={e => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === 'Escape') { e.preventDefault(); if (shown) dismiss(); else input.current?.blur(); }
          if (e.key === 'Enter') { e.preventDefault(); if (current) choose(current); else run(); }
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            const count = options.length;
            if (!count) return;
            e.preventDefault();
            setEditing(true);
            const next = e.key === 'ArrowDown' ? (index + 1) % count : index <= 0 ? count - 1 : index - 1;
            setIndex(next);
            requestAnimationFrame(() => document.getElementById(id + next)?.scrollIntoView({ block: 'nearest' }));
          }
        }} />
      {query && <button type="button" className="min-w-11 min-h-11 text-xl" aria-label="Clear search"
        onClick={() => { change(''); dismiss(); input.current?.focus(); }}>×</button>}
      <button type="button" onClick={run} disabled={busy} className="mr-1.5 min-h-11 px-3 sm:px-5 rounded-lg text-sm font-semibold bg-[var(--foreground)] text-[var(--background)] whitespace-nowrap">
        {mode === 'answer' ? 'Ask AI' : mode === 'similar' ? 'Find similar' : 'Search'}
      </button>
    </div>
    {shown && <div ref={menu} id={id} role="listbox" aria-label="Suggestions"
      className="absolute inset-x-0 top-full overflow-y-auto overscroll-contain rounded-xl bg-[var(--background)] border border-[var(--hairline)] shadow-xl divide-y divide-[var(--hairline)]"
      onMouseDown={e => e.preventDefault()}>
      {items.map((s,i) => <div key={s.href} role="option" id={id + i} aria-selected={index === i}
        onClick={() => choose(s)} className={'flex min-h-12 cursor-pointer items-center gap-3 px-4 py-2 hover:bg-gray-500/10 ' + (index === i ? 'bg-gray-500/15' : '')}>
        <span className={'min-w-0 flex-1 ' + (s.kind === 'AI' ? 'text-sm font-semibold text-[var(--accent)] line-clamp-2 break-words' : 'font-serif text-[17px] leading-snug') +
          (s.kind === 'Essay' || s.kind === 'Passage' || s.kind === 'Question' ? ' line-clamp-2' : '')}>
          {s.label}
        </span>
        <span className="shrink-0 text-xs text-[var(--ink-2)]">{s.kind === 'AI' ? 'Ask AI' : s.kind}</span>
      </div>)}
    </div>}
  </div>;
}
