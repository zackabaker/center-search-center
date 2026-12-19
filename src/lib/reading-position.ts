import { studyKey } from '@/lib/study-sync';
// Device-local bookmarks. Following a shared URL never silently restores a
// different place. Only a reader's explicit Continue link asks for restoration.
export interface ReadingPosition {
  slug: string;
  title: string;
  anchor: string;
  percent: number;
  updatedAt: number;
  /** Fraction of the way through very long paragraphs. */
  offset?: number;
}

export const POSITIONS_EVENT = 'csc-reading-positions-changed';
export const POSITIONS_KEY = 'csc-reading-positions';

function validPosition(value: unknown): value is ReadingPosition {
  if (!value || typeof value !== 'object') return false;
  const p = value as ReadingPosition;
  return typeof p.slug === 'string' && /^[\w-]+$/.test(p.slug)
    && typeof p.title === 'string' && !!p.title
    && typeof p.anchor === 'string' && /^p-[1-9]\d*$/.test(p.anchor)
    && Number.isInteger(p.percent) && p.percent > 0 && p.percent <= 100
    && Number.isFinite(p.updatedAt)
    && (p.offset === undefined || Number.isFinite(p.offset) && p.offset >= 0 && p.offset <= 1);
}

export function loadPositions(): ReadingPosition[] {
  try {
    const rows = JSON.parse(localStorage.getItem(studyKey(POSITIONS_KEY)) || '[]');
    return Array.isArray(rows) ? rows.filter(validPosition).sort((a, b) => b.updatedAt - a.updatedAt) : [];
  } catch { return []; }
}

export function savePosition(p: ReadingPosition) {
  if (!validPosition(p)) return;
  try {
    const rows = loadPositions().filter(row => row.slug !== p.slug);
    localStorage.setItem(studyKey(POSITIONS_KEY), JSON.stringify([p, ...rows].slice(0, 80)));
    window.dispatchEvent(new Event(POSITIONS_EVENT));
  } catch { /* restricted storage must not interrupt reading */ }
}

export function resumeHref(p: ReadingPosition): string {
  // Keep the paragraph out of the fragment here. Otherwise both the
  // browser and the router can scroll to it after fractional restoration.
  return '/post/' + encodeURIComponent(p.slug) + '?resume=' + p.anchor;
}

export function resumeFromLocation() {
  const url = new URL(window.location.href);
  if (url.hash || url.searchParams.has('hl') || url.searchParams.has('q')) return false;
  const id = url.searchParams.get('resume');
  if (!id || !/^p-[1-9]\d*$/.test(id)) return false;
  const position = loadPositions().find(p => p.anchor === id && url.pathname === '/post/' + p.slug);
  const el = position && document.getElementById(id);
  if (!position || !el) return false;
  const rect = el.getBoundingClientRect();
  window.scrollBy({ top: rect.top + rect.height * (position.offset || 0) - window.innerHeight * 0.24, behavior: 'instant' });
  return true;
}
