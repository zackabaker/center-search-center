'use client';
import { studyKey } from '@/lib/study-sync';

import { useState, useEffect } from 'react';

export interface SavedPost {
  slug: string;
  title: string;
  source: string;
  date: string | null;
  savedAt: string;
}

const KEY = 'csc-reading-list';

function load(): SavedPost[] {
  if (typeof window === 'undefined') return [];
  try { return JSON.parse(localStorage.getItem(studyKey(KEY)) || '[]'); } catch { return []; }
}

export function useReadingList() {
  const [list, setList] = useState<SavedPost[]>([]);

  useEffect(() => {
    const refresh=()=>setList(load());
    refresh();
    window.addEventListener('study-refresh',refresh);
    return ()=>window.removeEventListener('study-refresh',refresh);
  }, []);

  const isSaved = (slug: string) => list.some((p) => p.slug === slug);

  const toggle = (post: SavedPost) => {
    const next = isSaved(post.slug)
      ? list.filter((p) => p.slug !== post.slug)
      : [{ ...post, savedAt: new Date().toISOString() }, ...list];
    setList(next);
    localStorage.setItem(studyKey(KEY), JSON.stringify(next));
    window.dispatchEvent(new Event('study-change'));
  };

  const clear = () => { setList([]); localStorage.removeItem(studyKey(KEY)); window.dispatchEvent(new Event('study-change')); };

  return { list, isSaved, toggle, clear };
}
