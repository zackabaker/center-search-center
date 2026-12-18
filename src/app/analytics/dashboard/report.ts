import type { DayRow, StudyData, SessionView, SessionEvent } from '../data';
import { sourceName } from '../derive';
import { getPostMeta } from '@/lib/post-meta';
import { DAY } from '@/lib/reading-cohorts';
import { readingSteps } from '@/lib/reading-steps';

export const dayLabel = (day: string) =>
  new Date(day + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
export const signed = (n: number) => (n > 0 ? '+' + n.toLocaleString('en-US') : n.toLocaleString('en-US'));
export function change(now: number | null, before: number | null) {
  if (now === null || before === null) return null;
  if (before === 0) return now === 0 ? 'Flat' : 'From zero';
  const pct = (100 * (now - before)) / before;
  if (!pct) return 'Flat';
  return (pct > 0 ? '+' : '−') + (Math.abs(pct) < 1 ? '<1' : Math.round(Math.abs(pct))) + '%';
}
export const measures = {
  audience: { label: 'Active tabs / day', value: (r: DayRow) => r.activeTabs ?? null },
  reads: {
    label: 'Sustained reads',
    value: (r: DayRow) => (r.views === null ? null : Math.max(0, r.reads - r.readsMine)),
  },
  searches: {
    label: 'Searches',
    value: (r: DayRow) => (r.views === null ? null : Math.max(0, r.searches - r.searchesMine)),
  },
  returns: { label: 'Return days', value: (r: DayRow) => r.returns },
};
export type Metric = keyof typeof measures;

export function series(days: DayRow[], count: number) {
  return (Object.keys(measures) as Metric[]).map((id) => {
    const { value, label } = measures[id];
    const points = days
      .slice(1, 1 + 2 * count)
      .map((r) => ({ day: r.day, n: value(r) }))
      .reverse();
    const sum = (rows: typeof points) =>
      rows.length === count && rows.every((p) => p.n !== null) ? rows.reduce((a, p) => a + (p.n ?? 0), 0) : null;
    const current = sum(points.slice(-count)),
      prior = sum(points.slice(0, Math.max(0, points.length - count)));
    const show = (n: number | null) =>
      n === null ? '—' : id === 'audience' ? (n / count).toFixed(1) : n.toLocaleString('en-US');
    return {
      id,
      label,
      points,
      current,
      prior,
      total: show(current),
      baseline: show(prior),
      delta: change(current, prior),
      today: value(days[0]),
    };
  });
}
const nicknames: Record<string, string> = {
  '/past-questions': 'Past questions',
  '/ask/shared': 'Shared answers',
  '/': 'Home',
  '/begin': 'Getting started',
  '/search': 'Search',
  '/intro-center-study-zack-baker': 'Introduction to Center Study',
  '/guide': 'Guide',
  '/browse': 'Archive',
  '/concepts': 'Concepts',
  '/topics': 'Topics',
  '/ask': 'Ask',
  '/generative-anthropology': 'Generative Anthropology',
};
export function pageTitle(path: string) {
  if (path.startsWith('/post/')) return getPostMeta(path.slice(6))?.title ?? path.slice(6).replaceAll('-', ' ');
  return nicknames[path] ?? path.replace(/^\//, '').replaceAll('/', ' / ').replaceAll('-', ' ');
}
export const visible = (path: string) =>
  /^\/[a-zA-Z0-9/_-]*$/.test(path) &&
  !/^\/(?:\/|analytics|study|map|corpus|api|auth|account|mine|begin\/p|oracle\/a\/private|tutoring-notes)(\/|$)/.test(
    path,
  ) &&
  !path.startsWith('//');
type Page = { path: string; title: string; views: number; reads: number; lastViews: number; lastReads: number };
export function pageReport(days: StudyData['activityDays'], count: number) {
  const pages = new Map<string, Page>();
  const steps = new Map<string, number>();
  days.slice(1, 2 * count + 1).forEach((day, i) => {
    const prev = i >= count;
    for (const [key, n] of Object.entries(day)) {
      if (key.startsWith('step:') && !prev) {
        const k = key.slice(5) as keyof typeof readingSteps;
        if (Object.hasOwn(readingSteps, k)) steps.set(readingSteps[k], (steps.get(readingSteps[k]) ?? 0) + n);
        continue;
      }
      if (!key.startsWith('h:/') && !key.startsWith('r:/')) continue;
      const path = key.slice(2);
      if (!visible(path)) continue;
      const row = pages.get(path) ?? {
        path,
        title: pageTitle(path),
        views: 0,
        lastViews: 0,
        reads: 0,
        lastReads: 0,
      };
      row[key[0] === 'h' ? (prev ? 'lastViews' : 'views') : prev ? 'lastReads' : 'reads'] += n;
      pages.set(path, row);
    }
  });
  const rows = [...pages.values()].filter((p) => p.views || p.reads);
  const texts = rows.filter((p) => p.path.startsWith('/post/'));
  const mostRead = texts.filter((p) => p.reads).sort((a, b) => b.reads - a.reads || b.views - a.views);
  const rising = rows
    .filter((p) => p.views > p.lastViews)
    .sort((a, b) => b.views - b.lastViews - (a.views - a.lastViews));
  const cold = texts.filter((p) => p.views >= 10 && !p.reads).sort((a, b) => b.views - a.views);
  const mostViewed = rows.filter((p) => p.views > 0).sort((a, b) => b.views - a.views);
  return { mostRead, mostViewed, rising, cold, steps: [...steps].sort((a, b) => b[1] - a[1]) };
}
type Source = {
  name: string;
  visits: number;
  read: number;
  previous: number;
  continued: number;
  landing: Map<string, number>;
};
type Term = {
  q: string;
  mode: string;
  count: number;
  zero: number;
  opened: number;
  read: number;
  refined: number;
  latest: number;
  session: string;
  missId?: string;
  retryId?: string;
};
type Trace = { id: string; q: string; next?: string; path: string; title: string; read: boolean; t: number };
const clean = (q: string) => q.trim().replace(/\s+/g, ' ').toLowerCase();
function typing(e: SessionEvent, next?: SessionEvent) {
  return (
    next &&
    e.mode === next.mode &&
    next.t - e.t < 90000 &&
    clean(next.label).startsWith(clean(e.label)) &&
    next.label.length > e.label.length
  );
}
const content = (path?: string) =>
  !!path && visible(path) && /^\/(post|concepts|topics|guide|generative-anthropology)\//.test(path);

export function visitReport(all: SessionView[], end: number, count: number, trailStart: number) {
  const start = end - count * DAY;
  const sources = new Map<string, Source>(),
    terms = new Map<string, Term>();
  const traces: Trace[] = [];
  const recent: { q: string; id: string; t: number; mode: string }[] = [];
  let visits = 0,
    multi = 0,
    reading = 0,
    activations = 0;
  for (const s of all) {
    if (
      s.kind !== 'live' ||
      s.mine ||
      s.crawler ||
      !s.human ||
      s.start >= end + DAY ||
      s.end < start - count * DAY
    )
      continue;
    const events = s.events.filter((e) => e.t < end);
    const name = s.ref ? sourceName(s.ref) : 'Direct / unknown';
    const opens = events.filter((e) => e.type === 'page' && e.href && visible(e.href));
    if (s.start < end && s.start >= start - count * DAY && opens.length) {
      const src = sources.get(name) ?? {
        name,
        visits: 0,
        read: 0,
        previous: 0,
        continued: 0,
        landing: new Map<string, number>(),
      };
      if (s.start < start) src.previous++;
      else {
        src.visits++;
        visits++;
        const first = opens[0].href!;
        src.landing.set(first, (src.landing.get(first) ?? 0) + 1);
        if (events.some((e) => e.type === 'read')) {
          src.read++;
          reading++;
        }
        if (new Set(opens.map((e) => e.href)).size > 1) {
          src.continued++;
          multi++;
        }
        activations += events.filter((e) => ['save', 'share', 'listen'].includes(e.type)).length;
      }
      sources.set(name, src);
    }
    // A search is linked to the first actual destination, bounded by the next
    // search. Do not credit an unrelated text read later in the same tab.
    const list = s.events;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e.type !== 'search' || !e.label.trim() || e.t < start) continue;
      const next = list.slice(i + 1).find((x) => x.type === 'search');
      // A query extension after opening a result is a separate search.
      if (
        next &&
        (next.t < end) === (e.t < end) &&
        typing(e, next) &&
        !list
          .slice(i + 1, list.indexOf(next, i + 1))
          .some((x) => x.type === 'pick' || (x.type === 'page' && content(x.href)))
      )
        continue;
      const mode = e.mode === 'ask' ? 'Ask' : e.mode === 'meaning' ? 'Meaning' : 'Keyword';
      if (e.t >= end) {
        recent.push({ q: e.label, id: s.id, t: e.t, mode });
        continue;
      }
      const key = mode + ' ' + clean(e.label);
      const term: Term = terms.get(key) ?? {
        q: e.label,
        mode,
        count: 0,
        zero: 0,
        opened: 0,
        read: 0,
        refined: 0,
        latest: 0,
        session: s.id,
      };
      term.count++;
      if (e.t > term.latest) {
        term.latest = e.t;
        term.session = s.id;
      }
      if (mode !== 'Ask' && e.n === 0) {
        term.zero++;
        term.missId = s.id;
      }
      let dest = '',
        read = false,
        picked = false;
      for (const x of list.slice(i + 1)) {
        if (x.t >= end || x.type === 'search' || x.t - e.t > 30 * 60000) break;
        if (x.t - e.t <= 10 * 60000 && x.type === 'pick') picked = true;
        if (!dest && x.type === 'page' && content(x.href) && x.t - e.t <= 10 * 60000) dest = x.href!;
        if (dest && x.type === 'read' && x.href === dest) read = true;
      }
      if (dest || picked) term.opened++;
      if (read) term.read++;
      const revised = next && next.t < end && next.t - e.t < 5 * 60000 && clean(next.label) !== clean(e.label);
      if (!dest && !picked && revised) {
        term.refined++;
        term.retryId = s.id;
      }
      if (dest) {
        traces.push({
          id: s.id,
          q: e.label,
          next: revised ? next.label : undefined,
          path: dest,
          title: pageTitle(dest),
          read,
          t: e.t,
        });
      }
      terms.set(key, term);
    }
  }
  const queries = [...terms.values()].sort((a, b) => b.count - a.count || b.read - a.read || b.latest - a.latest);
  const hits = queries.reduce((sum, t) => sum + t.count, 0),
    opened = queries.reduce((sum, t) => sum + t.opened, 0);
  return {
    visits,
    reading,
    multi,
    activations,
    queries,
    hits,
    opened,
    recent: recent.sort((a, b) => b.t - a.t).slice(0, 5),
    traces: traces.sort((a, b) => Number(b.read) - Number(a.read) || b.t - a.t),
    sources: [...sources.values()]
      .filter((s) => s.visits > 0)
      .sort((a, b) => b.visits - a.visits)
      .map((s) => {
        const path = [...s.landing].sort((a, b) => b[1] - a[1])[0]?.[0];
        return { ...s, first: path ? pageTitle(path) : null };
      }),
    missing: queries.filter((q) => q.zero > 0).sort((a, b) => b.zero - a.zero),
    retries: queries.filter((q) => !q.zero && q.refined > 0).sort((a, b) => b.refined - a.refined),
    partial: trailStart > start,
    compare: trailStart <= start - count * DAY,
  };
}
