import Link from 'next/link';
import { getKV } from '@/lib/kv';
import type { StudyData } from './data';
import { timeET, timeOnlyET } from './ui';
import { activityAfter, classifySearches, type FreshSearch } from './search-visits';
export type { FreshSearch } from './search-visits';

// The search log read straight from the store on every page load — not from
// the console's five-minute memo — so a search shows up within seconds
// (owner, 2026-12-07: "a list of all the searches and it should be really up
// to date"). Every kind is here: keyword, meaning, AI question. The owner's
// own are kept and tagged; a burst of many different tabs inside one minute
// is tagged as automated rather than hidden.

export async function loadFreshSearches(limit = 1000): Promise<FreshSearch[]> {
  const kv = getKV();
  if (!kv) return [];
  let raw: unknown[] = [];
  try { raw = await kv.lrange<unknown>('search:log', 0, limit - 1); } catch { return []; }
  const rows: FreshSearch[] = [];
  for (const r of raw) {
    try {
      const e = (typeof r === 'string' ? JSON.parse(r) : r) as Record<string, unknown>;
      if (typeof e.q !== 'string' || typeof e.t !== 'number') continue;
      rows.push({
        q: e.q, t: e.t, mode: typeof e.mode === 'string' ? e.mode : 'keyword', mine: e.mine === true, input: e.h === 1,
        agent: typeof e.agent === 'string' ? e.agent : undefined,
        via: e.via === 'url' || e.via === 'submit' ? e.via : undefined,
        n: typeof e.n === 'number' ? e.n : undefined, sid: typeof e.sid === 'string' ? e.sid : undefined, auto: false,
      });
    } catch { /* skip a bad row */ }
  }
  const perMinute = new Map<number, Set<string>>();
  for (const r of rows) {
    if (r.mine || r.agent) continue;
    const m = Math.floor(r.t / 60_000);
    (perMinute.get(m) ?? perMinute.set(m, new Set()).get(m)!).add(r.sid ?? `${r.t}`);
  }
  for (const r of rows) r.auto = !r.mine && (perMinute.get(Math.floor(r.t / 60_000))?.size ?? 0) >= 8;
  return rows.sort((a, b) => b.t - a.t);
}

const KIND: Record<string, string> = { keyword: 'Keyword', meaning: 'Meaning', ask: 'AI' };
const dayET = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' });
const dayLongET = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'long', month: 'short', day: 'numeric' });

/** Newest first, under a heading for each day (Eastern time). */
export function SearchList({
  rows, data, outcomes,
}: {
  rows: FreshSearch[];
  data: StudyData;
  outcomes?: Map<string, 'opened' | 'read'>;
}) {
  const classified = classifySearches(rows, data.allSessions);
  const days: { key: string; label: string; items: typeof classified }[] = [];
  for (const r of classified) {
    const key = dayET.format(r.row.t);
    if (days[days.length - 1]?.key !== key) days.push({ key, label: dayLongET.format(r.row.t), items: [] });
    days[days.length - 1].items.push(r);
  }
  if (rows.length === 0) return <p className="mt-2 text-sm text-gray-400">Nothing logged yet.</p>;
  return (
    <div className="mt-2">
      {days.map((d) => (
        <section key={d.key} className="mt-4 first:mt-0">
          <h3 className="flex items-baseline justify-between border-b border-gray-200 dark:border-gray-800 pb-1 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
            <span>{d.label}</span>
            <span className="tabular-nums normal-case">{d.items.length}</span>
          </h3>
          <ol className="mt-1.5 space-y-1 text-sm">
            {d.items.map(({row:s, reader, visit, mine, automated, term}, i) => {
              const href = visit && '/analytics/session/' + visit.id;
              const out = outcomes?.get(`${s.t}|${s.q}`);
              return (
                <li key={`${s.t}-${i}`} className={`flex flex-wrap items-baseline gap-x-2 ${s.auto ? 'opacity-50' : ''}`}>
                  <span className="w-16 shrink-0 text-xs tabular-nums text-gray-400">{timeOnlyET.format(s.t)}</span>
                  <span className={`w-16 shrink-0 text-xs ${s.mode === 'ask' ? 'text-indigo-600 dark:text-indigo-300' : 'text-gray-400'}`}>{term ? 'Concept' : KIND[s.mode] ?? s.mode}</span>
                  <span className="min-w-0 break-words text-gray-800 dark:text-gray-200">“{s.q}”</span>
                  {s.n === 0 && <span className="text-xs text-rose-600 dark:text-rose-300">0 results</span>}
                  {mine && <span className="text-xs text-amber-600 dark:text-amber-300">you</span>}
                  {s.via && <span className="text-xs text-gray-500">{s.via === 'url' ? 'from URL' : 'in page'}</span>}
                  {!mine && s.agent && <span className="text-xs text-gray-500">{s.agent} · automated</span>}
                  {!mine && !s.agent && !reader && <span className="text-xs text-gray-500">{automated ? 'likely automated' : 'unconfirmed'}</span>}
                  {out === 'read' && <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">→ read a text</span>}
                  {out === 'opened' && <span className="text-xs text-gray-500 dark:text-gray-400">→ opened a result</span>}
                  {href && <Link href={href} className="text-xs text-gray-500 underline">visit →</Link>}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}


/**
 * The overview's list: readers' searches only, one line each. The query runs
 * the search; beside it, what that reader did next and for how long.
 */
export function QuietSearchList({ rows, data, cap = 15 }: { rows: FreshSearch[]; data: StudyData; cap?: number }) {
  const searches = classifySearches(rows, data.allSessions);
  const list: typeof searches = [];
  for (const item of searches) {
    if (!item.reader) continue;
    const r = item.row;
    const prev = list.at(-1)?.row;
    if (prev && prev.sid === r.sid && prev.mode === r.mode && prev.t - r.t < 60_000 && prev.q.toLowerCase().startsWith(r.q.toLowerCase())) continue;
    list.push(item);
  }
  const shown = list.slice(0, cap);
  const rest = list.slice(cap);
  const Row = ({item}: {item: typeof list[number]}) => {
    const {row:s, term, visit} = item;
    const href = visit && '/analytics/session/' + visit.id;
    const after = visit ? activityAfter(visit.end - s.t) : '';
    const readAfter = visit ? new Set(visit.events.filter((e) => e.type === 'read' && e.t >= s.t).map((e) => e.label)).size : 0;
    return (
      <li className="flex items-baseline gap-3 py-1.5 border-b border-gray-100 dark:border-gray-800/70">
        <a href={`/search?q=${encodeURIComponent(s.q)}`} target="_blank" rel="noreferrer" className="min-w-0 flex-1 break-words text-gray-900 dark:text-gray-100 hover:underline">
          {term ?? s.q}
          {s.mode === 'ask' && <span className="ml-2 text-xs text-indigo-600 dark:text-indigo-300">{term ? 'concept explanation' : 'asked'}</span>}
          {s.n === 0 && <span className="ml-2 text-xs text-rose-600 dark:text-rose-300">no results</span>}
        </a>
        <span className={`shrink-0 text-xs ${readAfter > 0 ? 'font-medium text-emerald-700 dark:text-emerald-300' : 'text-gray-500 dark:text-gray-400'}`}>
          {[readAfter ? 'read ' + readAfter : '', after].filter(Boolean).join(' · ')}
        </span>
        <span className="w-24 shrink-0 text-right text-xs tabular-nums text-gray-400">
          {href ? <Link href={href} className="hover:underline">{timeET.format(s.t)}</Link> : timeET.format(s.t)}
        </span>
      </li>
    );
  };
  if (shown.length === 0) return <p className="mt-2 text-sm text-gray-400">No recent searches with recorded input.</p>;
  return (
    <>
      <ol className="mt-2 text-sm">{shown.map((s, i) => <Row key={`${s.row.t}-${i}`} item={s} />)}</ol>
      {rest.length > 0 && (
        <details className="mt-1">
          <summary className="cursor-pointer py-1.5 text-xs text-gray-500 underline">{'Show '}{rest.length}{' earlier'}</summary>
          <ol className="text-sm">{rest.map((s, i) => <Row key={`${s.row.t}-${i}`} item={s} />)}</ol>
        </details>
      )}
    </>
  );
}
