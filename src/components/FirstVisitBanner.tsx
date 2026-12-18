'use client';

import { useSyncExternalStore } from 'react';

const key = 'csc-passage-help';
function subscribe(update: () => void) {
  window.addEventListener(key, update);
  return () => window.removeEventListener(key, update);
}
function visible() {
  try { return localStorage.getItem(key) !== 'hidden'; } catch { return false; }
}
export default function FirstVisitBanner() {
  const show = useSyncExternalStore(subscribe, visible, () => false);
  if (!show) return null;
  return <div className="reader-tip print:hidden">
    <span>Select text to explain, ask, save or share.</span>
    <button type="button" aria-label="Dismiss selection hint" onClick={() => {
      try { localStorage.setItem(key, 'hidden'); } catch {}
      window.dispatchEvent(new Event(key));
    }}>×</button>
  </div>;
}
