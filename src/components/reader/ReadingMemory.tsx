'use client';

import { useEffect } from 'react';
import { IDIOMS_EVENT, loadIdioms } from '@/lib/idioms';
import { savePosition } from '@/lib/reading-position';
import { escapeRe } from '@/lib/phrase-match';

// Recreate saved ink without inserting wrappers into React-owned nodes. The
// pilcrow, hover definitions, and other controls aren't part of the quotation.
function savedRanges(slug: string, blocks: HTMLElement[]) {
  const ranges: Range[] = [];
  const saved = loadIdioms().filter(row => row.slug === slug && row.anchor);
  if (!saved.length) return ranges;
  const indices = new Map(blocks.map((block, i) => [block.id, i]));
  for (const row of saved) {
    const start = indices.get(row.anchor!);
    if (start === undefined || !row.text?.trim()) continue;
    const entries: { node: Text; position: number }[] = [];
    let full = '';
    for (let i = start; i < blocks.length; i++) {
      const block = blocks[i];
      const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (node.parentElement?.closest('button, [role=tooltip], [data-nohl]')) continue;
        entries.push({ node: node as Text, position: full.length });
        full += node.textContent;
      }
      if (i === start && !full.includes(row.text.trim().split(/\s/)[0])) break;
      const match = new RegExp(row.text.trim().split(/\s+/).map(escapeRe).join('\\s+')).exec(full);
      if (match) {
        const end = match.index + match[0].length;
        const first = entries.find(e => e.position + e.node.length > match.index);
        const last = entries.find(e => e.position + e.node.length >= end);
        if (!first || !last) break;
        const range = new Range();
        range.setStart(first.node, match.index - first.position);
        range.setEnd(last.node, end - last.position);
        ranges.push(range);
        break;
      }
      if (i > start && full.length > 4000 + row.text.length) break;
      full += ' ';
    }
  }
  return ranges;
}

export default function ReadingMemory({ slug, title }: { slug: string; title: string }) {
  useEffect(() => {
    const article = document.querySelector('article[data-reader]');
    if (!article) return;
    const paragraphs = () => Array.from(article.querySelectorAll<HTMLElement>('[id^="p-"]'));
    let timer: ReturnType<typeof setTimeout>;
    let dirty = false;
    let active = false;
    // The initial scroll on a citation link is navigation, not reading.
    const engage = () => { active = true; };
    const record = () => {
      if (!dirty || !article.isConnected) return;
      dirty = false;
      const blocks = paragraphs();
      const first = blocks[0]?.getBoundingClientRect();
      const last = blocks.at(-1)?.getBoundingClientRect();
      if (!first || !last || first.top > window.innerHeight * 0.24) return;
      const line = window.innerHeight * 0.24;
      let lo = 0, hi = blocks.length;
      // Long books can have thousands of paragraphs.
      while (lo + 1 < hi) {
        const mid = (lo + hi) >>> 1;
        if (blocks[mid].getBoundingClientRect().top <= line) lo = mid;
        else hi = mid;
      }
      const box = blocks[lo].getBoundingClientRect();
      const offset = Math.min(1, Math.max(0, (line - box.top) / Math.max(1, box.height)));
      const finished = last.bottom <= window.innerHeight * 0.92;
      const percent = finished ? 100 : Math.max(1, Math.min(99,
        Math.round(100 * (line - first.top) / Math.max(1, last.bottom - first.top))));
      savePosition({ slug, title, anchor: blocks[lo].id, percent, offset, updatedAt: Date.now() });
    };
    const scroll = () => {
      if (!active) return;
      dirty = true;
      clearTimeout(timer);
      timer = setTimeout(record, 300);
    };
    const activate = ['wheel', 'touchmove', 'keydown', 'pointerdown'] as const;
    activate.forEach(event => window.addEventListener(event, engage, { passive: true }));
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('pagehide', record);
    document.addEventListener('visibilitychange', record);
    document.addEventListener('click', record, true);

    const applyInk = () => {
      if (!window.CSS?.highlights || typeof Highlight === 'undefined') return;
      const ink = new Highlight(...savedRanges(slug, paragraphs()));
      ink.priority = 2;
      CSS.highlights.set('reader-saved', ink);
    };
    const changed = () => {
      clearTimeout(redraw);
      redraw = setTimeout(applyInk, 80);
    };
    let redraw = setTimeout(applyInk, 100);
    const inkEvents = [IDIOMS_EVENT, IDIOMS_EVENT + '-applied', 'csc-term-links-changed', 'csc-post-hydrated', 'storage'];
    inkEvents.forEach(event => window.addEventListener(event, changed));
    return () => {
      clearTimeout(timer);
      clearTimeout(redraw);
      activate.forEach(event => window.removeEventListener(event, engage));
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('pagehide', record);
      document.removeEventListener('visibilitychange', record);
      document.removeEventListener('click', record, true);
      inkEvents.forEach(event => window.removeEventListener(event, changed));
      window.CSS?.highlights?.delete('reader-saved');
    };
  }, [slug, title]);
  return null;
}
