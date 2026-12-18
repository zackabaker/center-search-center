'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { articleParagraph, inPreview, loadCommunity, trackCommunityRead, useCommunityMarks } from '@/lib/community-client';
import type { Highlighted } from '@/lib/community';
import './reader.css';

function sentenceRange(el: HTMLElement, text: string) {
  // Search across inline links and emphasis. Leave native selection, the
  // original nodes, and the reader’s own private highlights untouched.
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes: { node: Text; start: number }[] = [];
  let raw = '';
  let n;
  while ((n = walker.nextNode())) {
    nodes.push({ node: n as Text, start: raw.length });
    raw += n.textContent;
  }
  const literal = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
  const match = new RegExp(literal).exec(raw);
  if (!match) return;
  const end = match.index + match[0].length;
  const first = nodes.find(({ node, start }) => start + node.length > match.index);
  const last = nodes.find(({ node, start }) => start + node.length >= end);
  if (!first || !last) return;
  const range = document.createRange();
  range.setStart(first.node, match.index - first.start);
  range.setEnd(last.node, end - last.start);
  return range;
}

type Marks = { slug: string; lines: Highlighted[]; preview: boolean };
const markName = 'study-popular';

function draw(marks: Marks) {
  const ranges: Range[] = [];
  const marked = new Set<HTMLElement>();
  for (const line of marks.lines) {
    const p = articleParagraph(line.anchor);
    if (!p) continue;
    const range = sentenceRange(p, line.text);
    if (!range) continue;
    ranges.push(range);
    if (!marked.has(p)) {
      p.dataset.popular = (marks.preview ? 'Preview · ' : '') + line.readers + '+ highlighted';
      marked.add(p);
    }
  }
  const supported = typeof Highlight !== 'undefined' && CSS.highlights;
  if (supported && ranges.length) {
    const highlight = new Highlight(...ranges);
    highlight.priority = -1;
    CSS.highlights.set(markName, highlight);
  }
  return () => {
    marked.forEach(p => delete p.dataset.popular);
    if (supported) CSS.highlights.delete(markName);
  };
}

export default function CommunityReader({ slug }: { slug: string }) {
  const enabled = useCommunityMarks();
  const [data, setData] = useState<Marks>();
  const marks = enabled && data?.slug === slug ? data : undefined;
  useEffect(() => trackCommunityRead(slug), [slug]);
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    void loadCommunity(inPreview()).then(feed => {
      if (!cancelled) setData({ slug, preview: feed.preview, lines: feed.highlights.filter(h => h.slug === slug) });
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [enabled, slug]);

  useEffect(() => {
    if (!marks?.lines.length) return;
    // PostContent is a separate Suspense island. Its fallback paragraphs
    // can be present before React expects them to be left untouched.
    let remove: (() => void) | undefined;
    const paint = () => {
      remove?.();
      if (document.querySelector('article[data-reader][data-reader-hydrated="true"]')) remove = draw(marks);
    };
    const observer = new MutationObserver(paint);
    const ready = () => {
      observer.disconnect();
      paint();
      marks.lines.forEach(({ anchor }) => {
        const el = document.getElementById(anchor);
        if (el) observer.observe(el, { subtree: true, childList: true, characterData: true });
      });
    };
    window.addEventListener('csc-post-hydrated', ready);
    ready();
    return () => {
      window.removeEventListener('csc-post-hydrated', ready);
      observer.disconnect();
      remove?.();
    };
  }, [marks]);

  if (!marks?.lines.length) return null;
  return (
    <aside data-community-reader="" className="my-6 border-y border-[var(--hairline)] py-3 print:hidden">
      <details>
        <summary className="cursor-pointer py-2 font-medium">
          {marks.preview && 'Preview · '}Popular highlights ({marks.lines.length})
        </summary>
        <ul className="divide-y divide-[var(--hairline)]">
          {marks.lines.map(line => (
            <li key={line.anchor + line.text}>
              <a href={'#' + line.anchor} className="block py-3 font-serif text-lg hover:text-[var(--accent)]">
                “{line.text}”
                <span className="mt-1 block font-sans text-sm text-[var(--ink-2)]">{line.readers}+ readers · Go to paragraph ↑</span>
              </a>
            </li>
          ))}
        </ul>
        <Link href={marks.preview ? '/community?preview=1' : '/community'} className="text-sm text-[var(--accent)] underline underline-offset-2">
          What others are reading
        </Link>
      </details>
    </aside>
  );
}
