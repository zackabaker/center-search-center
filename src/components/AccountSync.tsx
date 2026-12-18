'use client';

import { useEffect, useState } from 'react';
import { signedInHint } from '@/lib/account-client';
import {
  ARCHIVE_SESSION, archiveScope, bindArchive, IDIOMS_EVENT, importCandidates, importPassages,
  ownsLegacyArchive, syncArchive, uploadedArchive, type Idiom,
} from '@/lib/idioms';

const endpoint = '/api/me/idioms';

// Every new document starts unbound. Only a signed GET may open a member
// archive. A second tab changing accounts invalidates any pending upload.
export default function AccountSync() {
  useEffect(() => {
    let generation = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let running = false;
    let dirty = false;
    let stopped = false;
    const announce = (value: string) => {
      try { localStorage.setItem(ARCHIVE_SESSION, value); } catch {}
    };

    function invalidate() {
      generation++;
      clearTimeout(timer);
      bindArchive('');
    }

    async function refresh() {
      if (stopped) return;
      if (running) { dirty = true; return; }
      if (!signedInHint()) {
        invalidate();
        announce('guest');
        return;
      }
      const token = ++generation;
      running = true;
      dirty = false;
      try {
        const response = await fetch(endpoint, { cache: 'no-store', referrerPolicy: 'no-referrer' });
        if (token !== generation) return;
        if (response.status === 401) { invalidate(); return; }
        if (!response.ok) return;
        const { scope, idioms }: { scope: string; idioms: Idiom[] } = await response.json();
        if (!/^[a-f0-9]{64}$/.test(scope) || !Array.isArray(idioms)) return;
        const legacyOwner = await ownsLegacyArchive(scope);
        if (token !== generation || !signedInHint()) return;
        bindArchive(scope, legacyOwner);
        announce(scope);
        const pending = syncArchive(scope, idioms);
        if (!pending || token !== generation) return;
        const uploaded = await fetch(endpoint, {
          method: 'PUT',
          headers: { 'content-type': 'application/json', 'x-archive-scope': scope },
          body: JSON.stringify({ idioms: pending }),
        });
        if (token !== generation) return;
        if (uploaded.ok) uploadedArchive(scope, pending);
        else if (uploaded.status === 401 || uploaded.status === 409) invalidate();
      } catch { /* Unsynced edits remain in this account's own device cache. */ }
      finally {
        running = false;
        if (!stopped && dirty) schedule();
      }
    }
    function schedule() {
      if (!signedInHint()) return;
      clearTimeout(timer);
      timer = setTimeout(refresh, 400);
    }
    function changed(event: StorageEvent) {
      if (event.key === ARCHIVE_SESSION || event.key === null) {
        invalidate();
        void refresh();
      } else if (event.key.startsWith('csc-passages-v2:')) {
        window.dispatchEvent(new Event(IDIOMS_EVENT + '-applied'));
      }
    }
    function returned(e: PageTransitionEvent) {
      if (e.persisted) {
        invalidate();
        void refresh();
      }
    }
    window.addEventListener('storage', changed);
    window.addEventListener('pageshow', returned);
    window.addEventListener('online', refresh);
    window.addEventListener(IDIOMS_EVENT, schedule);
    void refresh();
    return () => {
      stopped = true;
      generation++;
      clearTimeout(timer);
      window.removeEventListener('storage', changed);
      window.removeEventListener('pageshow', returned);
      window.removeEventListener('online', refresh);
      window.removeEventListener(IDIOMS_EVENT, schedule);
    };
  }, []);

  return null;
}

// Never silently upload a guest or pre-migration archive. The review step
// names the destination and leaves the source intact, including on failure.
export function PassageImport() {
  const [groups, setGroups] = useState<ReturnType<typeof importCandidates>>([]);
  const [review, setReview] = useState<(typeof groups)[number]>();
  const [message, setMessage] = useState('');
  useEffect(() => {
    const refresh = () => {
      setGroups(importCandidates());
      setReview(current => current?.scope === archiveScope() ? current : undefined);
    };
    refresh();
    const events = [IDIOMS_EVENT, IDIOMS_EVENT + '-applied'];
    events.forEach(name => window.addEventListener(name, refresh));
    return () => events.forEach(name => window.removeEventListener(name, refresh));
  }, []);
  if (!groups.length && !message) return null;
  return (
    <section aria-label="Import passages" className="my-6 border-y border-[var(--hairline)] py-4 text-sm leading-relaxed">
      {groups.length > 0 && <>
        <h3 className="font-serif text-xl">Other passages on this device</h3>
        <p>On a shared browser, these may belong to someone else. Import only your own passages.</p>
        {groups.map(group => (
          <div key={group.source} className="mt-2">
            <p>{group.source === 'guest' ? 'Saved while signed out' : 'Earlier browser archive'} · {group.count} {group.count === 1 ? 'passage' : 'passages'}</p>
            {review?.source !== group.source ?
              <button className="min-h-11 text-[var(--accent)] underline" onClick={() => { setReview(group); setMessage(''); }}>
                Review import
              </button> :
              <>
                <p>Copy {review.count} {review.count === 1 ? 'passage' : 'passages'} to {review.scope === 'guest' ? 'this browser’s guest archive' : 'your signed-in account and sync across devices'}? The originals stay in this browser.</p>
                <div className="flex flex-wrap gap-x-5">
                  <button className="min-h-11 text-[var(--accent)] underline" onClick={() => {
                    const ok = importPassages(review);
                    setReview(undefined);
                    setMessage(ok ? 'Passages copied.' : 'Could not copy. Check storage, the 1,000-passage limit and your sign-in.');
                  }}>Import my passages</button>
                  <button className="min-h-11" onClick={() => setReview(undefined)}>Keep separate</button>
                </div>
              </>}
          </div>
        ))}
      </>}
      <p role="status">{message}</p>
    </section>
  );
}
