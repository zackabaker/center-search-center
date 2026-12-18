'use client';

import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { usePreview } from '@/components/PassageReader';
import { IDIOMS_EVENT, isSaved, rememberPassage, saveIdiom } from '@/lib/idioms';
import type { Excerpt } from '@/lib/concept-article';

function subscribe(refresh: () => void) {
  const events = [IDIOMS_EVENT, IDIOMS_EVENT + '-applied', 'storage'];
  for (const event of events) window.addEventListener(event, refresh);
  return () => { for (const event of events) window.removeEventListener(event, refresh); };
}

export default function ConceptPassage({ passage }: { passage: Excerpt }) {
  const { slug, title, source, url, author, text } = passage;
  const anchor = url.split('#')[1];
  const preview = usePreview();
  const saved = useSyncExternalStore(subscribe, () => isSaved(slug, text), () => false);
  const [failed, setFailed] = useState(false);

  function save() {
    saveIdiom({ slug, title, source, text, anchor });
    setFailed(!isSaved(slug, text));
  }

  return (
    <figure className="my-5 border-l-2 border-[var(--accent)] pl-4 sm:pl-6">
      <blockquote cite={url} className="font-serif text-lg leading-[1.53] sm:text-xl break-words">
        {text}
      </blockquote>
      <figcaption className="mt-3 text-sm leading-relaxed text-[var(--ink-2)]">
        {author} ·{' '}
        <Link href={'/post/' + slug + '?hl=' + anchor + '#' + anchor} prefetch={false}
          onClick={() => rememberPassage(slug, text)} className="font-medium text-[var(--accent)] underline underline-offset-3">
          {title}
        </Link>
      </figcaption>
      <div className="flex flex-wrap items-center gap-x-6 text-sm text-[var(--accent)]">
        <button type="button" className="min-h-11 hover:underline" onClick={() => preview({ slug, title, text, anchor })}>Read in context</button>
        <button type="button" className="min-h-11 hover:underline disabled:text-[var(--ink-2)]" disabled={saved}
          onClick={save}>{saved ? 'Saved ✓' : 'Save passage'}</button>
        {failed && !saved && <span role="status">Couldn’t save in this browser.</span>}
      </div>
    </figure>
  );
}
