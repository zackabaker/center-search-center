'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import SharePassage from './reader/SharePassage';
import type { Citation } from '@/lib/shared-passage';
import { parsePostDate } from '@/lib/dates';
import { isSaved, saveIdiom } from '@/lib/idioms';
import { shareHighlight } from '@/lib/community-client';
import PassageStudy from './reader/PassageStudy';

interface Props {
  original?:string;
  root?:React.RefObject<HTMLElement|null>;
  title: string;
  author: string;
  date: string | null;
  url: string;
  slug: string;
  source: string;
}

interface Selection {
  text: string;
  x: number;
  y: number;
  anchor: string;
  range: Range;
}

function selectedPassage(article:Element|null): Selection | null {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !selection.rangeCount) return null;
  const range = selection.getRangeAt(0);
  if (!article?.contains(range.commonAncestorContainer)) return null;
  const start = range.startContainer;
  const el = start instanceof Element ? start : start.parentElement;
  const anchor=el?.closest<HTMLElement>('[data-anchor]')?.dataset.anchor || el?.closest('[id^="p-"]')?.id;
  if (!anchor || !/^p-\d+$/.test(anchor)) return null;
  const text = selection.toString().replace(/¶/g, ' ').replace(/\s+/g, ' ').trim();
  if (text.length < 2) return null;
  const rect = range.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0 || rect.bottom <= 0 || rect.top >= window.innerHeight) return null;
  const half = Math.min(168, window.innerWidth / 2 - 6);
  const host=article.closest('dialog')?.getBoundingClientRect();
  const x = Math.max(half + 6+(host?.left||0), Math.min(rect.left + rect.width / 2,(host?.right||window.innerWidth)-half-6));
  const y = rect.top > 112 ? rect.top - 56 : Math.min(rect.bottom + 8, window.innerHeight - 60);
  return { text, x, y, anchor, range: range.cloneRange() };
}

export default function QuoteShare({ title, author, date, url, slug, source, root, original }: Props) {
  const [sharing,setSharing]=useState<Citation>();
  const [selection, setSelection] = useState<Selection | null>(null);
  const [study, setStudy] = useState<{ start: 'ask' | 'explain'; selected: Selection } | null>(null);
  const [notice, setNotice] = useState<{ message: string; saved?: boolean; manual?: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const tapping = useRef(false);

  useEffect(() => {
    const article = root?.current ?? document.querySelector('article[data-reader]');
    const scroller=article?.closest('[data-reader-scroll]');
    let pending: ReturnType<typeof setTimeout>;
    function update() {
      clearTimeout(pending);
      if (study || sharing || tapping.current) return;
      if (window.getSelection()?.isCollapsed) {
        setSelection(null);
        return;
      }
      pending = setTimeout(() => setSelection(selectedPassage(article)), 190);
    }
    function scroll() {
      clearTimeout(pending);
      setSelection(null);
      if (!window.getSelection()?.isCollapsed) update();
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setSelection(null);
        setNotice(null);
      }
    }
    function release() { tapping.current = false; }
    document.addEventListener('selectionchange', update);
    document.addEventListener('keydown', escape);
    document.addEventListener('pointerup', release);
    document.addEventListener('pointercancel', release);
    scroller?.addEventListener('scroll',scroll,{passive:true});
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', scroll);
    if (study && article && window.CSS?.highlights && typeof Highlight !== 'undefined') {
      const mark = new Highlight(study.selected.range);
      mark.priority = 3;
      CSS.highlights.set('reader-active', mark);
    }
    return () => {
      clearTimeout(pending);
      document.removeEventListener('selectionchange', update);
      document.removeEventListener('keydown', escape);
      document.removeEventListener('pointerup', release);
      document.removeEventListener('pointercancel', release);
      scroller?.removeEventListener('scroll',scroll);
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', scroll);
      window.CSS?.highlights?.delete('reader-active');
    };
  }, [study,root,sharing]);

  useEffect(() => () => clearTimeout(timer.current), []);

  function hint(message: string, saved = false, manual?: string) {
    clearTimeout(timer.current);
    setNotice({ message, saved, manual });
    if (!manual) timer.current = setTimeout(() => setNotice(null), 3200);
  }

  function action(kind: 'explain' | 'ask' | 'save' | 'share' | 'copy') {
    if (!selection) return;
    const { text, anchor } = selection;
    setSelection(null);
    setNotice(null);
    window.getSelection()?.removeAllRanges();
    if (text.length > 2000) {
      hint('Select a shorter passage, up to 2,000 characters.');
      return;
    }
    if (kind === 'ask' || kind === 'explain') {
      setStudy({ start: kind, selected: selection });
      return;
    }
    if (kind === 'save') {
      const existing = isSaved(slug, text);
      saveIdiom({ text, slug, title, source, anchor });
      const saved = isSaved(slug, text);
      if (!existing && saved) void shareHighlight(slug, anchor, text);
      hint(saved ? 'Saved to My Study' : 'Storage unavailable. Try copying instead.', saved);
      return;
    }
    const year = parsePostDate(date)?.getFullYear();
    const link = url + '#' + anchor;
    const citation = '“' + text + '”\n\n— ' + author + ', “' + title + '”' + (year ? ' (' + year + ')' : '');
    async function copy() {
      const payload = citation + '\n' + link;
      try {
        await navigator.clipboard.writeText(payload);
        hint('Copied with citation');
      } catch {
        hint('Copy this citation', false, payload);
      }
    }
    if(kind==='share')setSharing({title,author,date,slug,source,text,anchor});
    else void copy();
  }

  return <>
    {sharing && <SharePassage content={original} citation={sharing} close={()=>setSharing(undefined)} />}
    {selection && !study && <div role="group" aria-label="Selected passage" className="reader-selection-menu print:hidden"
      style={{ left: selection.x, top: selection.y }}
      onPointerDown={e => { tapping.current = true; e.preventDefault(); }}
      onMouseDown={e => e.preventDefault()}>
      {(['explain', 'ask', 'save', 'copy', 'share'] as const).map(kind =>
        <button key={kind} type="button" title={kind === 'copy' ? 'Copy with citation' : undefined}
          onClick={() => action(kind)}
          onTouchEnd={e => {
            e.preventDefault();
            tapping.current = false;
            action(kind);
          }}>{kind==='copy'?'Cite':kind[0].toUpperCase() + kind.slice(1)}</button>
      )}
    </div>}
    {notice && <div className="reader-notice print:hidden" role="status">
      {notice.message}
      {notice.saved && <Link href="/my-study?tab=passages" className="ml-2 underline">Open ↗</Link>}
      {notice.manual && <>
        <textarea aria-label="Citation" className="w-full mt-2" readOnly rows={5} value={notice.manual} onFocus={e => e.target.select()} />
        <button onClick={() => setNotice(null)} className="underline">Close</button>
      </>}
    </div>}
    {study && <PassageStudy start={study.start} close={() => setStudy(null)} source={{
      title, author, slug, anchor: study.selected.anchor, text: study.selected.text,
    }} />}
  </>;
}
