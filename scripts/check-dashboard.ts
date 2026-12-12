// Run with node --import tsx scripts/check-dashboard.ts. No live data or store.
import assert from 'node:assert/strict';
import { change, pageReport, series, visitReport } from '../src/app/analytics/dashboard/report';
import type { DayRow, SessionEvent, SessionView } from '../src/app/analytics/data';
import { readingStep } from '../src/lib/reading-steps';
import { DAY } from '../src/lib/reading-cohorts';

const end = Date.parse('2026-12-12T00:00:00Z');
const days = Array.from(
  { length: 57 },
  (_, i) =>
    ({
      day: new Date(end - i * DAY).toISOString().slice(0, 10),
      activeTabs: i === 0 ? 1000 : i <= 7 ? 12 : 8,
      reads: 6,
      readsMine: 1,
      searches: 4,
      searchesMine: 2,
      views: 20,
      returns: 0,
    }) as DayRow,
);
const [audience, reads, searches, returns] = series(days, 7);
assert.equal(audience.today, 1000);
assert.equal(audience.total, '12.0');
assert.equal(audience.baseline, '8.0');
assert.equal(audience.delta, '+50%');
assert.equal(audience.points.at(-1)?.day, '2026-12-11');
assert.equal(reads.current, 35);
assert.equal(searches.current, 14);
assert.equal(returns.delta, 'Flat');
assert.equal(change(1, 0), 'From zero');
days[9].activeTabs = null;
assert.equal(series(days, 7)[0].delta, null);
assert.equal(series(days, 14)[0].total, '—');
assert.equal(series(days, 28)[1].prior, 140);

const ranking = pageReport(
  [
    { 'h:/': 1000 },
    {
      'h:/': 20,
      'h:/post/b': 10,
      'h:/post/a': 9,
      'r:/post/a': 2,
      'h:/analytics': 100,
      'h:/corpus': 100,
      'h://elsewhere': 100,
      'step:essay': 4,
      'step:unknown': 2,
    },
    { 'h:/': 19, 'r:/post/a': 1 },
  ],
  1,
);
assert.equal(ranking.mostViewed[0].path, '/');
assert.equal(ranking.mostRead[0].lastReads, 1);
assert.equal(ranking.cold[0].path, '/post/b');
assert.equal(ranking.rising[0].path, '/post/b');
assert.deepEqual(ranking.steps, [['Text → another text', 4]]);
assert.equal(readingStep('/post/a', '/post/a'), null);
assert.equal(readingStep('/concepts/mimesis', '/post/a'), 'primary');
assert.equal(readingStep('/analytics', '/post/a'), null);

const t = end - DAY + 1000;
const base = { start: t, end: t + 300000, id: 'test', kind: 'live', human: true, ref: 'google.com' };
const event = (s: number, type: SessionEvent['type'], label: string, n?: number) => ({
  t: t + s * 1000,
  type,
  label,
  n,
  href: label.startsWith('/') ? label : undefined,
});
const example = {
  ...base,
  events: [
    event(0, 'page', '/search'),
    event(1, 'search', 'def'),
    event(2, 'search', 'deferral', 5),
    event(5, 'page', '/post/a'),
    event(110, 'read', '/post/b'),
    event(120, 'search', 'absent', 0),
    event(130, 'search', 'mimesis', 2),
    event(140, 'search', 'center', 3),
    event(142, 'page', '/post/b'),
    event(250, 'read', '/post/b'),
    event(260, 'save', '/post/b'),
  ],
} as SessionView;
const other = { ...example, id: 'other', events: [event(150, 'search', 'ABSENT', 3)] };
const result = visitReport(
  [example, other, { ...example, mine: true }, { ...example, crawler: true }, { ...example, human: false }],
  end,
  7,
  end - 10 * DAY,
);
assert.equal(result.visits, 1);
assert.equal(result.sources[0].name, 'Google');
assert.equal(result.hits, 5);
assert.equal(result.opened, 2);
assert.equal(result.missing[0].missId, 'test');
assert.equal(result.missing[0].count, 2);
assert.equal(result.retries[0].q, 'mimesis');
assert.equal(result.traces.filter((r) => r.read).length, 1);
assert.equal(result.traces[0].q, 'center');
assert.equal(result.activations, 1);
assert.equal(result.compare, false);
assert.equal(result.partial, false);
const modes = visitReport(
  [{
    ...example,
    events: ['keyword', 'meaning', 'ask'].map((mode, i) => ({
      ...event(10 * i, 'search', 'same phrase', 0), mode,
    })),
  }],
  end, 7, end - 14 * DAY,
);
assert.deepEqual(modes.queries.map(q => q.mode).sort(), ['Ask', 'Keyword', 'Meaning']);
assert.equal(modes.missing.length, 2); // Ask doesn't return a result count.
console.log('Dashboard comparisons, page rankings, exclusions, steps and query attribution passed.');
