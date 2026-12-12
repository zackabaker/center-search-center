// Run with node --import tsx scripts/check-dashboard.ts. No live data or store.
import assert from 'node:assert/strict';
import { change, pageReport, series, visitReport } from '../src/app/analytics/dashboard/report';
import { growth, paths } from '../src/app/analytics/dashboard/paths';
import type { DaySummary, DayRow, SessionEvent, SessionView } from '../src/app/analytics/data';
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
  [
    {
      ...example,
      events: ['keyword', 'meaning', 'ask'].map((mode, i) => ({
        ...event(10 * i, 'search', 'same phrase', 0),
        mode,
      })),
    },
  ],
  end,
  7,
  end - 14 * DAY,
);
assert.deepEqual(modes.queries.map((q) => q.mode).sort(), ['Ask', 'Keyword', 'Meaning']);
assert.equal(modes.missing.length, 2); // Ask doesn't return a result count.
// The feed keeps visits separate even when one tab returns.
const earlier = { ...example, id: 'earlier', sid: 'shared', badges: [], eventsTotal: 10 };
const latest = {
  ...other,
  id: 'later',
  sid: 'shared',
  badges: ['returning · 2d'],
  end: end + 60000,
  eventsTotal: 1,
  events: [{ ...event(0, 'search', 'Why a sign?'), t: end + 1000, mode: 'ask' }],
};
const answer = { t: end + 10000, q: 'Why a sign?', a: 'Example response' };
const feed = paths(
  [earlier, latest, { ...earlier, mine: true }, { ...earlier, human: false }, { ...earlier, crawler: true }],
  end + 60000,
  [answer],
);
assert.equal(feed.length, 2);
assert.equal(feed[0].status, 'Back after 2 days');
assert.equal(feed[0].related, 1);
assert.equal(feed[0].steps[0].answer, answer.a);
assert.equal(feed[1].steps.filter((x) => x.query).length, 4);
assert.equal(feed[1].steps.find((x) => x.label === 'absent')?.issue, true);
assert.equal(feed[1].read, true);
assert.equal(paths([latest], end + 60000, [answer, answer])[0].steps[0].answer, undefined);
assert.equal(paths([latest], end + 60000, [{ ...answer, t: end + 190000 }])[0].steps[0].answer, undefined);
const daySummaries = days.map((d) => ({ day: d.day, full: 3, ret: 1 }) as DaySummary);
const trends = growth({ days, daySummaries });
assert.deepEqual(trends.weeks[0].values, [21, 14, 35, 7]);
assert.equal(trends.weeks[1].values[0], null);
assert.deepEqual(
  trends.months.map((m) => m.label),
  ['Dec 1 – Dec 11', 'Nov 1 – Nov 11'],
);
assert.deepEqual(
  trends.months.map((m) => m.values[1]),
  [22, 22],
);
assert.equal(trends.spike, '');
days[1].searches = 51;
assert.match(growth({ days, daySummaries }).spike, /Dec 11/);
const march = days.map((d, i) => ({
  ...d,
  day: new Date(Date.parse('2024-03-31') - i * DAY).toISOString().slice(0, 10),
}));
assert.deepEqual(
  growth({ days: march, daySummaries: [] }).months.map((m) => m.label),
  ['Mar 1 – Mar 29', 'Feb 1 – Feb 29'],
);
console.log('Passed dashboard comparisons, visits, answer matching, filters and growth windows.');
