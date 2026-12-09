// Fire-and-forget: the Share button was pressed on a text. On a phone, Share
// is how a reader sends a text to a listening app (ElevenReader and the
// like), so a Share pressed on a text opened from Discover is written to the
// visit's trail as "listen" (owner's observation, 2026-12-09: Discover → open
// → Share → listen is a common way the site is used). Any other Share is
// written as "share". Anonymous like the rest of the trail; never throws.
import { getSid } from './session-id';

const DISCOVER = 'csc-discover';

/** Called when a Discover pick is opened, so a later Share on it can be told apart. */
export function markDiscover(slug: string): void {
  try { sessionStorage.setItem(DISCOVER, slug); } catch { /* ignore */ }
}

export function logShare(slug: string): void {
  if (typeof window === 'undefined') return;
  try {
    const sid = getSid();
    if (!sid) return;
    const mine = !!localStorage.getItem('csc-mine');
    const fromDiscover = sessionStorage.getItem(DISCOVER) === slug;
    fetch('/api/activity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sid, path: `/post/${slug}`, ev: fromDiscover ? 'listen' : 'share', ...(mine ? { mine: true } : {}) }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* best-effort */
  }
}
