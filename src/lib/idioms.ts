import { progress } from '@/lib/study-progress';
import { sendTrailEvent } from './log-action';
import { signedInHint } from './account-client';
// The reader's idiom archive — passages they chose to keep.
//
// Lives in this browser's localStorage, so it works with no account. When the
// reader is signed in, AccountSync mirrors it to their account (see
// src/components/AccountSync.tsx); the active scope is bound only after a verified response.
//
// Client-only.

export interface Idiom {
  id: string;
  text: string;
  slug: string;
  title: string;
  source: string;
  /** Stable #p-N paragraph anchor in the post, when known. */
  anchor: string | null;
  savedAt: string;
}

const LEGACY = 'csc-idioms';
const LEGACY_OWNER = 'csc-idioms-owner';
const GUEST = 'guest';
const keyFor = (scope: string) => 'csc-passages-v2:' + scope;
export const ARCHIVE_SESSION = 'csc-passages-session';
let active = '';
let knownLegacyOwner = false;

// Only use a member namespace after checking the actual session. Never
// infer the signed-in user from a previous visitor’s localStorage values.
export function archiveScope() {
  if (!signedInHint()) return active ? '' : GUEST;
  return active;
}

export function bindArchive(scope: string, legacyOwner = false) {
  active = scope;
  knownLegacyOwner = legacyOwner;
  window.dispatchEvent(new Event(IDIOMS_EVENT + '-applied'));
}

export async function ownsLegacyArchive(scope: string) {
  try {
    const owner = localStorage.getItem(LEGACY_OWNER);
    if (!owner || !scope) return false;
    const data = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('archive:' + owner));
    return Array.from(new Uint8Array(data), b => b.toString(16).padStart(2, '0')).join('') === scope;
  } catch { return false; }
}

/** Fired on window whenever the archive changes (this tab). */
export const IDIOMS_EVENT = 'csc-idioms-changed';
const MAX = 1000;

function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/** Same passage from the same post always gets the same id, so saving twice is a no-op. */
export function idiomId(slug: string, text: string): string {
  return `${hash(slug)}-${hash(text.replace(/\s+/g, ' ').trim().toLowerCase())}`;
}

// Persist pending edits with the local copy, so a reload during the debounce
// period (or a network error) cannot turn an offline save into a lost item.
type Archive = { rows: Idiom[]; add: string[]; remove: string[] };

function readArchive(scope: string): Archive {
  const raw = localStorage.getItem(keyFor(scope));
  if (raw === null) return { rows: [], add: [], remove: [] };
  const data = JSON.parse(raw);
  if (!Array.isArray(data?.rows) || !Array.isArray(data?.add) || !Array.isArray(data?.remove)) throw Error('Unreadable archive');
  return data;
}

export function loadIdioms(): Idiom[] {
  if (typeof window === 'undefined') return [];
  const scope = archiveScope();
  try { return scope ? readArchive(scope).rows : []; } catch { return []; }
}

function persist(scope: string, data: Archive, silent: boolean) {
  if (!scope || scope !== archiveScope()) return false;
  try { localStorage.setItem(keyFor(scope), JSON.stringify(data)); }
  catch { return false; }
  window.dispatchEvent(new Event(IDIOMS_EVENT + (silent ? '-applied' : '')));
  return true;
}

function edits(rows: Idiom[], before: Archive) {
  const add = new Set(before.add);
  const remove = new Set(before.remove);
  const was = new Set(before.rows.map(r => r.id));
  const now = new Set(rows.map(r => r.id));
  for (const id of now) if (!was.has(id)) { add.add(id); remove.delete(id); }
  for (const id of was) if (!now.has(id)) { remove.add(id); add.delete(id); }
  return { rows, add: [...add], remove: [...remove] };
}

export function storeIdioms(rows: Idiom[]) {
  const scope = archiveScope();
  if (!scope || rows.length > MAX) return false;
  try {
    const before = readArchive(scope);
    return persist(scope, scope === GUEST ? { rows, add: [], remove: [] } : edits(rows, before), false);
  } catch { return false; }
}

export function syncArchive(scope: string, server: Idiom[]) {
  if (!scope || scope === GUEST || scope !== archiveScope()) return;
  const current = readArchive(scope);
  const pending = new Set(current.add);
  const removed = new Set(current.remove);
  const existing = new Set(server.map(x => x.id));
  const rows = [...current.rows.filter(x => pending.has(x.id) && !existing.has(x.id)),
    ...server.filter(x => !removed.has(x.id))];
  if (rows.length > MAX) throw Error('Archive full');
  const next = edits(rows, { rows: server, add: [], remove: [] });
  if (!persist(scope, next, true)) throw Error('Cannot store archive');
  return next.add.length || next.remove.length ? rows : undefined;
}

export function uploadedArchive(scope: string, uploaded: Idiom[]) {
  if (!scope || scope !== archiveScope()) return;
  const rows = readArchive(scope).rows;
  // Retain newer local edits made while this upload was in flight.
  persist(scope, edits(rows, { rows: uploaded, add: [], remove: [] }), true);
}

export function importCandidates() {
  const scope = archiveScope();
  if (!scope) return [];
  try {
    // The previous client removed the owner marker on logout. Unclaimed
    // legacy saves require a separate, explicit choice even for a guest.
    const legacy = !localStorage.getItem(LEGACY_OWNER) || knownLegacyOwner
      ? JSON.parse(localStorage.getItem(LEGACY) || '[]') : [];
    const guest = scope !== GUEST ? readArchive(GUEST).rows : [];
    const sources = [{ source: 'guest', items: guest }, { source: 'legacy', items: Array.isArray(legacy) ? legacy : [] }];
    const current = new Set(readArchive(scope).rows.map(x => x.id));
    return sources.map(({ source, items }) => {
      const rows: Idiom[] = items.filter((row: Idiom) => row && typeof row.id === 'string' && typeof row.text === 'string'
        && typeof row.title === 'string' && typeof row.slug === 'string' && !current.has(row.id));
      return { source, scope, rows, count: rows.length };
    }).filter(group => group.count > 0);
  } catch { return []; }
}

export function importPassages(group: ReturnType<typeof importCandidates>[number]) {
  if (group.scope !== archiveScope()) return false;
  const existing = loadIdioms();
  const ids = new Set(existing.map(x => x.id));
  return storeIdioms([...group.rows.filter(x => !ids.has(x.id)), ...existing]);
}

export function saveIdiom(input: Omit<Idiom, 'id' | 'savedAt'>): Idiom {
  const text = input.text.replace(/^…\s*/, '').replace(/\s*…$/, '').replace(/\s+/g, ' ').trim().slice(0, 2000);
  const id = idiomId(input.slug, text);
  const list = loadIdioms();
  const existing = list.find((x) => x.id === id);
  if (existing) return existing;
  const idiom: Idiom = { ...input, text, id, savedAt: new Date().toISOString() };
  storeIdioms([idiom, ...list]);
  if (loadIdioms().some(x => x.id === id)) {
    progress('save',input.slug);
    sendTrailEvent('save','/post/'+input.slug);
  }
  return idiom;
}

export function removeIdiom(id: string): void {
  storeIdioms(loadIdioms().filter((x) => x.id !== id));
}

export function isSaved(slug: string, text: string): boolean {
  const clean = text.replace(/^…\s*/, '').replace(/\s*…$/, '').replace(/\s+/g, ' ').trim().slice(0, 2000);
  const id = idiomId(slug, clean);
  return loadIdioms().some((x) => x.id === id);
}

/** Link that opens the post at its top with the passage lightly highlighted. */
export function passageHref(slug: string, anchor: string | null, text: string): string {
  if (anchor) return `/post/${slug}?hl=${anchor}`;
  const lead = text.replace(/^…\s*/, '').split(/\s+/).slice(0, 8).join(' ');
  return `/post/${slug}?q=${encodeURIComponent(lead)}`;
}

/** Hand the exact passage to the post page, so it can mark just those words
    inside a very long paragraph. Call on click, before navigating. */
export function rememberPassage(slug: string, text: string): void {
  try {
    sessionStorage.setItem('csc-hl', JSON.stringify({ slug, text: text.replace(/^…\s*/, '').replace(/\s*…$/, '') }));
  } catch { /* fine — the paragraph-level tint still applies */ }
}
