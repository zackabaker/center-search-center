'use client';

import { useState, useEffect, useRef } from 'react';
import { applyTheme, currentTheme, type ThemeMode } from '@/lib/theme';
import ShowCommunityMarks from '@/components/community/ShowCommunityMarks';
import { useReadingList, type SavedPost } from '@/hooks/useReadingList';

const MODES = [['normal', 'Paper'], ['sepia', 'Sepia'], ['night', 'Night']] as const;

export function SaveEssay({ post }: { post: Omit<SavedPost, 'savedAt'> }) {
  const { isSaved, toggle } = useReadingList();
  const saved = isSaved(post.slug);
  const [error, setError] = useState(false);
  return <button type="button" aria-pressed={saved} title={saved ? 'Remove essay from My Study' : 'Save essay to My Study'}
    onClick={() => {
      try {
        toggle({ ...post, savedAt: new Date().toISOString() });
        setError(false);
      } catch { setError(true); }
    }}>
    {error ? 'Storage full' : saved ? 'Saved' : 'Save'}
  </button>;
}

export default function ReadingControls() {
  const [open, setOpen] = useState(false);
  const [focus, setFocus] = useState(false);
  const [fontSize, setFontSize] = useState(19);
  const [mode, setMode] = useState<ThemeMode>('normal');
  const [termLinks, setTermLinks] = useState(true);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    function restore() {
      setMode(currentTheme());
      try {
        setTermLinks(localStorage.getItem('csc-term-links') !== 'off');
        const size = Number(localStorage.getItem('csc-font-size'));
        if (Number.isInteger(size) && size >= 13 && size <= 26) {
          root.style.setProperty('--prose-font-size', size + 'px');
        }
      } catch { /* use CSS defaults */ }
      setFontSize(Math.round(parseFloat(getComputedStyle(root).getPropertyValue('--prose-font-size'))) || 19);
    }
    restore();
    window.addEventListener('csc-theme-changed', restore);
    return () => {
      window.removeEventListener('csc-theme-changed', restore);
      root.style.removeProperty('--prose-font-size');
    };
  }, []);

  useEffect(() => {
    if (!focus && !open) return;
    const root = document.documentElement;
    root.toggleAttribute('data-reader-focus', focus);
    function outside(e: PointerEvent) {
      if (!container.current?.contains(e.target as Node)) setOpen(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key !== 'Escape' || document.querySelector('[data-reader-panel]')) return;
      if (open) setOpen(false);
      else setFocus(false);
      trigger.current?.focus({ preventScroll: true });
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      root.removeAttribute('data-reader-focus');
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open, focus]);

  function resize(size: number) {
    setFontSize(size);
    document.documentElement.style.setProperty('--prose-font-size', size + 'px');
    try { localStorage.setItem('csc-font-size', String(size)); } catch {}
  }

  function toggleTerms() {
    const next = !termLinks;
    try { localStorage.setItem('csc-term-links', next ? 'on' : 'off'); } catch { return; }
    setTermLinks(next);
    window.dispatchEvent(new Event('csc-term-links-changed'));
  }

  return <div ref={container} className="reader-preferences relative">
    <button ref={trigger} type="button" aria-expanded={open} aria-label="Reading settings" title="Reading settings"
      className="font-serif text-xl" onClick={() => setOpen(!open)}>Aa</button>
    {open && <div className="reader-options" role="group" aria-label="Reading settings">
      <div className="flex items-center justify-between">
        <span className="font-medium">Text size</span>
        <div>
          <button type="button" disabled={fontSize <= 13} aria-label="Decrease font size" onClick={() => resize(fontSize - 1)}>A−</button>
          <button type="button" title="Reset text size" aria-label={'Reset text size, now ' + fontSize} onClick={() => resize(19)}>{fontSize}</button>
          <button type="button" disabled={fontSize >= 26} aria-label="Increase font size" onClick={() => resize(fontSize + 1)}>A+</button>
        </div>
      </div>
      <div className="grid grid-cols-3 border-y border-[var(--hairline)]">
        {MODES.map(([key, name]) => <button key={key} type="button" aria-pressed={key === mode}
          onClick={() => applyTheme(key)}>{name}</button>)}
      </div>
      <button type="button" className="flex w-full items-center justify-between" aria-pressed={termLinks} onClick={toggleTerms}>
        Concept links <span>{termLinks ? 'On' : 'Off'}</span>
      </button>
      <ShowCommunityMarks />
      <button type="button" className="w-full text-left border-t border-[var(--hairline)]" onClick={() => { setOpen(false); setFocus(true); }}>
        Enter focus mode
      </button>
    </div>}
    {focus && <button type="button" className="reader-exit" onClick={() => setFocus(false)}>Exit focus</button>}
  </div>;
}
