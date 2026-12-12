import type { SessionView } from '../data';
import { readerSessions } from '../derive';
import { findConcept } from '@/lib/query-shape';
import { DAY } from '@/lib/reading-cohorts';

type Flow = {
  name: string;
  visits: number;
  reads: number;
  saves: number;
  shares: number;
  searches: number;
  opens: number;
  origins: Map<string, number>;
  destinations: Map<string, number>;
};
function flow(rows: Map<string, Flow>, name: string) {
  if (!rows.has(name))
    rows.set(name, {
      name,
      visits: 0,
      reads: 0,
      saves: 0,
      shares: 0,
      searches: 0,
      opens: 0,
      origins: new Map(),
      destinations: new Map(),
    });
  return rows.get(name)!;
}
const bump = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);
export const ranked = (m: Map<string, number>) => [...m].sort((a, b) => b[1] - a[1]);
const slug = (path: string) => /^\/(?:concepts|corpus)\/([a-z0-9-]+)$/.exec(path)?.[1];

export function metrics(all: SessionView[], until: number, days = 7) {
  const since = until - days * DAY;
  const readers = readerSessions(all)
    .filter((s) => s.human && s.start < until)
    .sort((a, b) => a.start - b.start);
  const totals = new Map<string, number>(),
    durations: number[] = [];
  const concepts = new Map<string, Flow>(),
    campaigns = new Map<string, Flow>(),
    journeys = new Map<string, number>();
  let visits = 0,
    deep = 0,
    saves = 0,
    shares = 0,
    searches = 0,
    converted = 0,
    explored = 0,
    reads = 0;
  for (const s of readers) {
    // The trail carries running tab totals. Subtract what previous episodes reported.
    const included = s.start >= since;
    let seconds = 0;
    if (s.end <= until)
      for (const [path, t] of Object.entries(s.times ?? {})) {
        const key = `${s.sid ?? s.id}|${path}`;
        const prev = totals.get(key) ?? 0;
        seconds += Math.max(0, t.secs - prev);
        totals.set(key, Math.max(prev, t.secs));
      }
    if (!included) continue;
    if (seconds) durations.push(seconds);
    visits++;
    const campaign = s.campaign ? flow(campaigns, s.campaign) : null;
    if (campaign) campaign.visits++;
    let origin = '',
      concept: Flow | undefined,
      next = '',
      query = 0;
    const chain: string[] = [],
      seen = new Set<string>(),
      texts = new Set<string>();
    for (const e of s.events) {
      if (e.t >= until) break;
      const path = e.href ?? '';
      if (e.type === 'search') {
        searches++;
        query = e.t;
        const term = findConcept(e.label);
        if (term) flow(concepts, term.slug).searches++;
        concept = undefined;
        next = '';
        origin = '';
      }
      if (e.type === 'page') {
        const id = slug(path);
        if (id) {
          concept = flow(concepts, id);
          concept.opens++;
          if (origin) bump(concept.origins, origin);
          if (!seen.has(id)) {
            concept.visits++;
            seen.add(id);
          }
          next = '';
        } else if (path.startsWith('/post/')) {
          if (concept && !next) {
            bump(concept.destinations, path);
            next = path;
          } else if (next !== path) concept = undefined;
        } else {
          concept = undefined;
          next = '';
        }
        origin = path.startsWith('/post/') ? path : '';
        if (id || origin) {
          const name = id ? '◆ ' + id : e.label;
          if (name !== chain.at(-1)) chain.push(name);
        }
      }
      if (e.type === 'read' || e.type === 'save' || e.type === 'share') {
        const key = e.type === 'read' ? 'reads' : e.type === 'save' ? 'saves' : 'shares';
        if (campaign) campaign[key]++;
        if (concept && (next === path || slug(path) === concept.name)) concept[key]++;
        if (e.type === 'read') {
          reads++;
          if (path) texts.add(path);
          if (query && e.t - query <= 30 * 60000) {
            converted++;
            query = 0;
          }
        } else if (e.type === 'save') saves++;
        else shares++;
      }
    }
    if (texts.size >= 3) deep++;
    if (seen.size) explored++;
    if (chain.length >= 2) bump(journeys, chain.slice(0, 4).join(' → '));
  }
  durations.sort((a, b) => a - b);
  const mid = durations.length / 2;
  const median = mid ? Math.round((durations[Math.ceil(mid) - 1] + durations[Math.floor(mid)]) / 2) : null;
  const order = (m: Map<string, Flow>) =>
    [...m.values()].sort((a, b) => b.visits + b.searches - a.visits - a.searches);
  return {
    visits,
    deep,
    saves,
    shares,
    searches,
    converted,
    explored,
    reads,
    median,
    hours: durations.reduce((a, b) => a + b, 0) / 3600,
    concepts: order(concepts),
    campaigns: order(campaigns),
    journeys: ranked(journeys),
  };
}
export function readingBrief(all: SessionView[], now: number) {
  const m = metrics(all, now);
  const top = m.concepts[0];
  return [
    `${m.hours.toFixed(2)} active reading hours across ${m.visits} visits with input. ${m.deep} visits reached three sustained reads.${m.searches ? ` ${m.converted} of ${m.searches} searches preceded a read within 30 minutes.` : ''}`,
    ...(top
      ? [
          `${top.name.replaceAll('-', ' ')} had ${top.opens} concept opens, ${top.searches} matched searches and ${top.reads} onward reads.`,
        ]
      : []),
  ];
}
