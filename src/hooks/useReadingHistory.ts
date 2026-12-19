'use client';
import { studyKey } from '@/lib/study-sync';

import { POSITIONS_KEY, POSITIONS_EVENT } from '@/lib/reading-position';
import { useMemo, useSyncExternalStore } from 'react';

export interface HistoryEntry {
  slug: string;
  title: string;
  source: string;
  date: string | null;
  viewedAt: string;
}

const KEY = 'csc-history';
const MAX = 30;

const READ_KEY = 'csc-read-posts';

function snapshot(key: string) {
  try { return localStorage.getItem(key) ?? '[]'; } catch { return '[]'; }
}

function decode<T>(raw: string): T[] {
  try {
    const rows = JSON.parse(raw);
    return Array.isArray(rows) ? rows : [];
  } catch { return []; }
}

export function trackView(entry: Omit<HistoryEntry, 'viewedAt'>) {
  const history = decode<HistoryEntry>(snapshot(KEY)).filter(h => h && h.slug !== entry.slug);
  history.unshift({ ...entry, viewedAt: new Date().toISOString() });
  try {
    localStorage.setItem(KEY, JSON.stringify(history.slice(0, MAX)));
    window.dispatchEvent(new Event(POSITIONS_EVENT));
  } catch { /* Storage may be disabled. */ }
}

export function clearReadingHistory() {
  for (const key of [KEY, studyKey(POSITIONS_KEY), 'csc-reading-path', 'csc-personal-path', READ_KEY]) localStorage.removeItem(key);
  window.dispatchEvent(new Event(POSITIONS_EVENT));
}

function subscribe(listener: () => void) {
  window.addEventListener(POSITIONS_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(POSITIONS_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}

export function useReadingHistory() {
  const raw = useSyncExternalStore(subscribe, () => snapshot(KEY), () => '[]');
  const read = useSyncExternalStore(subscribe, () => snapshot(READ_KEY), () => '[]');
  const history = useMemo(() => decode<HistoryEntry>(raw), [raw]);
  const readSlugs = useMemo(() => new Set(decode<string>(read)), [read]);
  return { history, readSlugs, clear: clearReadingHistory };
}
