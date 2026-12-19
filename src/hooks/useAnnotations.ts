'use client';
import { studyKey } from '@/lib/study-sync';

import { useSyncExternalStore } from 'react';
import { NOTE_EVENT } from '@/lib/commonplace';

const KEY = 'csc-annotations';

export function loadAnnotations(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try { return JSON.parse(localStorage.getItem(studyKey(KEY)) || '{}'); } catch { return {}; }
}

function subscribe(listener: () => void) {
  window.addEventListener('study-refresh',listener);
  window.addEventListener(NOTE_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener('study-refresh',listener);
    window.removeEventListener(NOTE_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}

export function useAnnotations(slug: string) {
  const note = useSyncExternalStore(subscribe, () => {
    const value = loadAnnotations()?.[slug];
    return typeof value === 'string' ? value : '';
  }, () => '');
  return { note, save: (text: string) => storeAnnotation(slug, text) };
}

export function storeAnnotation(slug: string, text: string) {
  try {
    const all = loadAnnotations();
    if (text.trim()) all[slug] = text;
    else delete all[slug];
    localStorage.setItem(studyKey(KEY), JSON.stringify(all));
    window.dispatchEvent(new Event(NOTE_EVENT));
    return true;
  } catch { return false; }
}
