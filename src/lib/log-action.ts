import { getSid } from './session-id';
import { activityPath, type AnswerTiming, type SearchAction } from './search-events';

// Mirror an engagement event into the session trail (/api/activity), so a
// visit's timeline on /study shows texts actually read and follows clicked,
// not just pages opened. Aggregate counting stays /api/convert's job.
export function sendTrailEvent(ev: string, path?: string, timing?: AnswerTiming) {
  try {
    const sid = getSid();
    if (!sid) return;
    let mine = false;
    try { mine = !!localStorage.getItem('csc-mine'); } catch { /* ignore */ }
    fetch('/api/activity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sid, path: activityPath(path ?? location.pathname), ev, ...timing, ...(mine ? { mine: true } : {}) }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* best-effort */
  }
}

export function logAction(action: SearchAction, timing?: AnswerTiming) {
  sendTrailEvent('ux:' + action, undefined, timing);
}
