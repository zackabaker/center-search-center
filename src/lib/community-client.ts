'use client';

import { useSyncExternalStore } from 'react';
import { fingerprint, selectedSentence, type Community, type Contribution, type Preferences, type Sharing } from './community';

const URL = '/api/community';
const request = { referrerPolicy: 'no-referrer', cache: 'no-store' } as const;
const visibleKey = 'cs-popular-highlights';

export async function preferences(): Promise<Preferences> {
  const res = await fetch(URL + '?preferences=1', request);
  if (!res.ok) throw new Error('Community preferences unavailable');
  return res.json();
}

export async function changePreferences(next: Sharing): Promise<Preferences> {
  const res = await fetch(URL, {
    ...request, method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind: 'preferences', ...next }),
  });
  if (!res.ok) throw new Error('Could not save preferences');
  // Verify the signed cookie survived browsers that block storage.
  const saved = await preferences();
  if (saved.reading !== next.reading || saved.highlights !== next.highlights) throw new Error('Cookie unavailable');
  return saved;
}

export async function loadCommunity(preview = false): Promise<Community> {
  const res = await fetch(URL + (preview ? '?preview=1' : ''), {
    credentials: 'omit', referrerPolicy: 'no-referrer',
  });
  if (!res.ok) throw new Error('Community activity unavailable');
  return res.json();
}

// Opt-in is checked here and again server-side. Never send selected text,
// annotations, query parameters, or an account identifier in an event.
async function submit(event: Contribution) {
  await fetch(URL, {
    ...request, method: 'POST', keepalive: true,
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(event),
  });
}

export function articleParagraph(anchor: string) {
  const el = document.getElementById(anchor);
  if (!el || !el.closest('article')) return;
  return el.matches('p,blockquote') ? el : el.querySelector<HTMLElement>(':scope > p, :scope > blockquote');
}

export function inPreview() {
  return new URLSearchParams(location.search).get('community') === 'preview';
}

export async function shareHighlight(slug: string, anchor: string | null | undefined, text: string) {
  try {
    if (!anchor || !/^p-[1-9]\d*$/.test(anchor) || inPreview()) return;
    const paragraph = articleParagraph(anchor);
    if (!paragraph) return;
    const line = selectedSentence(paragraph.textContent ?? '', text);
    if (!line || !(await preferences()).highlights) return;
    await submit({ kind: 'highlights', slug, anchor, sentence: line.sentence, fingerprint: await fingerprint(line.text) });
  } catch { /* Saving remains private on any failure. */ }
}

// Visible reading time, never background tabs, prefetches, previews, or a
// timer started before consent. No catch-up event when a setting is enabled.
export function trackCommunityRead(slug: string) {
  if (inPreview()) return;
  let disposed = false;
  let timer: number | undefined;
  const stop = () => window.clearTimeout(timer);
  const watch = () => {
    stop();
    if (document.visibilityState !== 'visible') return;
    timer = window.setTimeout(() => {
      if (disposed || document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', watch);
      // A different tab may have turned sharing off or changed accounts.
      void preferences().then(p => {
        if (!disposed && p.reading && document.visibilityState === 'visible') return submit({ kind: 'reading', slug });
      }).catch(() => {});
    }, 45_000);
  };
  void preferences().then(prefs => {
    if (disposed || !prefs.reading) return;
    document.addEventListener('visibilitychange', watch);
    watch();
  }).catch(() => {});
  return () => {
    disposed = true;
    stop();
    document.removeEventListener('visibilitychange', watch);
  };
}

function subscribe(listener: () => void) {
  window.addEventListener('storage', listener);
  window.addEventListener(visibleKey, listener);
  return () => {
    window.removeEventListener('storage', listener);
    window.removeEventListener(visibleKey, listener);
  };
}

let temporary: boolean | undefined;
function visible() {
  try { return localStorage.getItem(visibleKey) !== 'off'; }
  catch { return temporary ?? true; }
}

export function useCommunityMarks() {
  return useSyncExternalStore(subscribe, visible, () => true);
}

export function setCommunityMarks(enabled: boolean) {
  try { localStorage.setItem(visibleKey, enabled ? 'on' : 'off'); }
  catch { temporary = enabled; }
  window.dispatchEvent(new Event(visibleKey));
}
