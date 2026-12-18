import epigraphs from '../data/epigraphs.json';

export type DailyQuote = (typeof epigraphs)[number];

const DAY_MS = 86_400_000;

// Select a reader's calendar day locally. Do date arithmetic at UTC midnight
// so a clock change doesn't skip or repeat an issue at a DST boundary.
export function localDateKey(now = new Date()): string {
  return [now.getFullYear().toString().padStart(4, '0'), (now.getMonth() + 1).toString().padStart(2, '0'),
    now.getDate().toString().padStart(2, '0')].join('-');
}

function dayNumber(key: string) {
  const d = new Date(key + 'T00:00:00Z');
  if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0, 10) !== key) {
    throw new RangeError('Expected a valid calendar date');
  }
  return d.getTime() / DAY_MS;
}

export function shiftDate(key: string, days: number) {
  return new Date((dayNumber(key) + days) * DAY_MS).toISOString().slice(0, 10);
}

export function dailyQuote(key: string): DailyQuote {
  const i = dayNumber(key) % epigraphs.length;
  return epigraphs[(i + epigraphs.length) % epigraphs.length];
}

export function dailyQuotePath(q: DailyQuote) {
  return '/post/' + encodeURIComponent(q.slug) + '?hl=' + encodeURIComponent(q.anchor) + '#' + encodeURIComponent(q.anchor);
}

export function dailyIssueLabel(key: string) {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
  }).format(new Date(dayNumber(key) * DAY_MS));
}
