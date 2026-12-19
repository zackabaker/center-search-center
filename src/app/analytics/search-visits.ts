import type { SessionView } from './data';
import { explanationTerm } from '@/lib/query-shape';

export type FreshSearch = {
  q: string; mode: string; mine: boolean; n?: number; sid?: string;
  t: number; auto: boolean; input?: boolean; agent?: string; via?: 'url' | 'submit';
};

type Visit = Pick<SessionView, 'sid' | 'kind' | 'start' | 'end' | 'human' | 'crawler' | 'mine'>;

// Match the visit containing the search, never just the first visit in a tab.
// The raw search log can be newer than the dashboard's cached sessions.
export function classifySearches<T extends Visit>(rows: FreshSearch[], sessions: T[]) {
  const byTab = new Map<string, T[]>();
  for (const v of sessions) {
    if (!v.sid || v.kind !== 'live') continue;
    const visits = byTab.get(v.sid) ?? [];
    visits.push(v);
    byTab.set(v.sid, visits);
  }
  return rows.map(row => {
    const visit = row.sid ? byTab.get(row.sid)?.find(v => v.start <= row.t && row.t <= v.end) : undefined;
    const mine = row.mine || !!visit?.mine;
    const automated = !!row.agent || row.auto || !!visit?.crawler;
    const reader = !mine && !automated && !!row.sid && !!(row.input || visit?.human);
    const term = row.mode === 'ask' ? explanationTerm(row.q) : undefined;
    return { row, visit, mine, automated, reader, term };
  });
}

export function activityAfter(ms: number) {
  if (ms < 1000) return '';
  return ms < 60_000 ? Math.floor(ms / 1000) + 's later' : Math.round(ms / 60_000) + ' min later';
}
