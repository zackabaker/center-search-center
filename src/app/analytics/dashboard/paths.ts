import type { AskHit, StudyData, SessionView, SessionEvent } from '../data';
import { sourceName } from '../derive';
import { explanationTerm } from '@/lib/query-shape';
import { DAY } from '@/lib/reading-cohorts';
import { dayLabel, pageTitle, visible } from './report';

const dateKey = (t: number) => new Date(t).toISOString().slice(0, 10);
const pretty = (t: number) => dayLabel(dateKey(t));
const et = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});
const counts = (n: number, word: string) => n + ' ' + word + (n === 1 ? '' : 's');
const normalize = (v: string) => v.toLowerCase().trim().replace(/\s+/g, ' ');

type Step = {
  action: string;
  label: string;
  url?: string;
  note?: string;
  issue?: boolean;
  query?: boolean;
  answer?: string;
};
function question(e: SessionEvent, following: SessionEvent[], truncated: boolean): Step {
  const ask = e.mode === 'ask';
  const empty = !ask && e.n === 0;
  const facts: string[] = [];
  if (!ask && e.n != null) facts.push(counts(e.n, 'result'));
  const stay = following.find((x) => x.type === 'stay' && x.n);
  if (stay) facts.push(stay.n + 's on results');
  const next = following.at(-1);
  const opened = following.some(
    (x) =>
      x.action === 'preview' || x.type === 'pick' ||
      x.type === 'read' ||
      (x.type === 'page' && x.href && !['/search', '/ask'].includes(x.href)),
  );
  const retried =
    next?.type === 'search' && next.t - e.t <= 300000 && normalize(next.label) !== normalize(e.label);
  if (!opened && !ask) {
    if (retried) facts.push('Searched again without opening a page');
    else if (!truncated && !empty) facts.push('No open recorded');
  }
  const concept = ask ? explanationTerm(e.label) : undefined;
  return {
    action: concept ? 'Concept explanation' : ask ? 'Asked' : e.mode === 'meaning' ? 'By meaning' : 'Searched',
    label: concept ?? e.label,
    query: true,
    issue: empty || (!ask && !opened && retried),
    note: facts.join(' · '),
  };
}

// The two logs have no shared question ID. Show only an unambiguous
// candidate, marked as a match, and never match a possibly truncated query.
function answerMatches(all: SessionView[], answers: AskHit[]) {
  const prompts = all.flatMap((s) =>
    s.events.filter((e) => e.type === 'search' && e.mode === 'ask' && e.label.length < 200),
  );
  const matched = new Map<SessionEvent, AskHit>();
  const ambiguous = new Set<SessionEvent>();
  for (const answer of answers) {
    const candidates = prompts.filter(
      (e) => answer.t >= e.t && answer.t - e.t <= 180000 && e.label === answer.q.trim(),
    );
    if (candidates.length !== 1) continue;
    const [e] = candidates;
    if (matched.has(e)) ambiguous.add(e);
    matched.set(e, answer);
  }
  for (const e of ambiguous) matched.delete(e);
  return matched;
}
function stepsOf(s: SessionView, answers: Map<SessionEvent, AskHit>) {
  const steps: Step[] = [];
  const events = s.events;
  for (let i = 0; i < events.length; i++) {
    const e = events[i],
      path = e.href && visible(e.href) ? e.href : undefined;
    if (e.type === 'search') {
      let end = i + 1;
      while (end < events.length && events[end].type !== 'search') end++;
      const next = events[end];
      // Remove only unfinished typing, never an earlier query that led to a click.
      if (
        next &&
        e.mode !== 'ask' &&
        e.n !== 0 &&
        next.mode === e.mode &&
        next.t - e.t < 90000 &&
        normalize(next.label).startsWith(normalize(e.label)) &&
        next.label.length > e.label.length &&
        events.slice(i + 1, end).every((x) => x.type === 'stay')
      )
        continue;
      const step = question(e, events.slice(i + 1, end + 1), s.eventsTotal > events.length);
      const response = answers.get(e);
      if (response) {
        step.answer = response.a + (response.aLen || response.cut ? ' … [partial answer]' : '');
        if (response.weak || response.cut) {
          step.issue = true;
          step.note = response.cut ? 'Answer cut short' : 'Possible gap in the answer';
        }
      }
      steps.push(step);
    } else if (e.type === 'action') {
      steps.push({ action: 'Search activity', label: e.label });
    } else if (e.type === 'page' && path) {
      if (steps.length && ['/ask', '/search'].includes(path)) continue;
      if (steps.at(-1)?.url === path) continue;
      const timing = s.times?.[path];
      const note = timing
        ? [
            (timing.secs >= 60
              ? Math.floor(timing.secs / 60) + 'm ' + (timing.secs % 60) + 's'
              : timing.secs + 's') + ' active',
            timing.depth + '% down',
          ].join(' · ')
        : undefined;
      steps.push({ action: steps.length ? 'Opened' : 'Arrived', url: path, label: pageTitle(path), note });
    } else if (e.type === 'read' && path) {
      const prior = steps.at(-1);
      if (prior?.url === path && ['Arrived', 'Opened'].includes(prior.action)) {
        prior.action = 'Read';
        prior.note ??= '90s or more · at least halfway';
      } else
        steps.push({ action: 'Read', label: pageTitle(path), url: path, note: '90s or more · at least halfway' });
    } else if (e.type === 'pick' && events[i + 1]?.type !== 'page') {
      steps.push({ action: 'Clicked', label: e.label.replace(/^opened /, '') });
    } else if (e.type === 'begin') {
      steps.push({ action: 'Reading path', label: e.label });
    } else if (e.type === 'follow') {
      steps.push({ action: 'Followed', label: e.label.replace(/^followed /, '') });
    } else if (e.type === 'share' || e.type === 'listen' || e.type === 'save') {
      steps.push({
        action: e.type === 'save' ? 'Saved' : 'Share button',
        label: path ? pageTitle(path) : e.label,
        url: path,
      });
    }
  }
  return steps;
}

export function paths(all: SessionView[], now: number, answers: AskHit[] = []) {
  const matched = answerMatches(all, answers);
  const start = now - 30 * DAY;
  const groups = new Map<string, number>();
  const rows = all.flatMap((s) => {
    if (s.kind !== 'live' || s.mine || s.crawler || !s.human || s.end < start || s.start > now) return [];
    const steps = stepsOf(s, matched);
    if (!steps.length) return [];
    const back = s.badges.find((x) => x.startsWith('returning'));
    const days = Number(back?.match(/\d+/)?.[0]);
    const key = s.sid || s.id;
    groups.set(key, (groups.get(key) ?? 0) + 1);
    const searched = steps.some((x) => x.query),
      read = steps.some((x) => x.action === 'Read');
    return [
      {
        id: s.id,
        key,
        when: et.format(s.start),
        last: s.end,
        source: s.ref ? sourceName(s.ref) : 'Direct / unknown',
        device: s.device === 'm' ? 'Phone' : s.device === 'd' ? 'Larger screen' : '',
        status: days ? 'Back after ' + counts(days, 'day') : s.badges.includes('first visit') ? 'First visit' : '',
        searched,
        read,
        issue: steps.some((x) => x.issue),
        steps,
        truncated: s.eventsTotal > s.events.length,
      },
    ];
  });
  return rows.sort((a, b) => b.last - a.last).map((row) => ({ ...row, related: (groups.get(row.key) ?? 1) - 1 }));
}
export type Path = ReturnType<typeof paths>[number];

type Sample = number | null;
const total = (values: Sample[]) =>
  values.every((n) => n !== null) ? values.reduce<number>((sum, n) => sum + (n ?? 0), 0) : null;
export function growth(data: Pick<StudyData, 'days' | 'daySummaries'>) {
  const today = Date.parse(data.days[0].day);
  const summaries = new Map(data.daySummaries.map((d) => [d.day, d]));
  const daily = new Map(
    data.days.slice(1).map((d) => {
      const summary = d.day >= '2026-11-18' && d.activeTabs != null ? summaries.get(d.day) : undefined;
      return [
        d.day,
        {
          explored: summary?.full ?? null,
          returns: summary?.ret ?? null,
          searches: d.views == null ? null : Math.max(0, d.searches - d.searchesMine),
          reads: d.views == null ? null : Math.max(0, d.reads - d.readsMine),
        },
      ];
    }),
  );
  const keys = ['explored', 'searches', 'reads', 'returns'] as const;
  function window(start: number, n: number) {
    const rows = Array.from({ length: n }, (_, i) => daily.get(dateKey(start + i * DAY)));
    const values = keys.map((k) => total(rows.map((d) => d?.[k] ?? null)));
    return { label: pretty(start) + (n > 1 ? ' – ' + pretty(start + (n - 1) * DAY) : ''), values };
  }
  const weeks = Array.from({ length: 8 }, (_, i) => window(today - (i + 1) * 7 * DAY, 7));
  // Compare the same part of each calendar month. On the first, compare
  // the two completed months, using the shorter one's day count.
  const yesterday = new Date(today - DAY),
    year = yesterday.getUTCFullYear(),
    month = yesterday.getUTCMonth();
  const length = Math.min(yesterday.getUTCDate(), new Date(Date.UTC(year, month, 0)).getUTCDate());
  const months = [window(Date.UTC(year, month, 1), length), window(Date.UTC(year, month - 1, 1), length)];
  // One exceptional day merits a note, not a daily chart. Use 14 preceding
  // complete days, a minimum absolute increase and a robust local baseline.
  let spike = '';
  for (let off = 1; off <= 7; off++) {
    const day = today - off * DAY;
    const n = daily.get(dateKey(day))?.searches;
    const prev = Array.from({ length: 14 }, (_, i) => daily.get(dateKey(day - (i + 1) * DAY))?.searches)
      .filter((x): x is number => x != null)
      .sort((a, b) => a - b);
    if (n == null || prev.length !== 14) continue;
    const median = (prev[6] + prev[7]) / 2;
    if (n >= Math.max(median * 3, median + 10)) {
      spike =
        pretty(day) +
        ' stood out with ' +
        n +
        ' searches and questions. The median over the prior two weeks was ' +
        median +
        '.';
      break;
    }
  }
  return { weeks, months, spike };
}
export type Growth = ReturnType<typeof growth>;
