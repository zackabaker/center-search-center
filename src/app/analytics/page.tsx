import Link from 'next/link';
import { recentPostNotes } from './data';
import { buildFreshInsights } from './derive';
import { buildReachCharts } from './reach';
import { loadConsole } from './load';
import { SearchList, loadFreshSearches } from './fresh';
import NotesEditor from './NotesEditor';
import TrendsPanel from './TrendsPanel';
import XReachPanel from './XReachPanel';
import {
  InsightList, JourneyCard, Unavailable, dayLabel, fmt, fold, sessionHref, statsHref, thead,
  timeET, topJourneys,
} from './ui';
import { listNotes } from '@/lib/analytics-notes';
import { listDigests } from '@/lib/analytics-digest';
import { readGscSnapshot } from '@/lib/gsc';
import { readX } from '@/lib/x-analytics';
import { readAllGrowth } from '@/lib/growth';

// /analytics — the overview. One screen: how the lines are moving, what the
// week amounted to in sentences, the few things most worth doing, and the
// latest of what readers searched, read and did. Everything else lives in
// the rooms (see RoomNav).

export const dynamic = 'force-dynamic';

export default async function AnalyticsPage() {
  const data = await loadConsole();
  if (!data) return <Unavailable />;

  const [notes, digests, gsc, xSnap, growth] = await Promise.all([
    listNotes(),
    listDigests(12),
    readGscSnapshot(),
    readX().catch(() => null),
    readAllGrowth().catch(() => []),
  ]);
  const reach = buildReachCharts(data, xSnap, growth);

  const d30 = data.days.slice(0, 30);

  // data.days[0] is today, still partial — yesterday vs. the day before is
  // the freshest apples-to-apples comparison there is, and it moves every
  // day instead of once a week.
  const freshInsights = data.days[1] && data.days[2] ? buildFreshInsights(data.days[1], data.days[2]) : [];
  // The single most notable visit in the last day and a half — not the
  // week's best (that's "Journeys" below), the most recent thing worth a
  // look right now.
  const freshJourney = topJourneys(data, 1, 36 * 3_600_000)[0] ?? null;

  const journeys = topJourneys(data, 3);
  const fresh = (await loadFreshSearches(60)).slice(0, 40);
  const sessionsById = new Map(data.allSessions.map((x) => [x.id, x]));
  // The owner's notes, the corpus's own events (a new essay published), and
  // X posting days — so the readers/searches/reads charts above can show
  // whether a day with more posts on X was also a day with more of either,
  // without a chart of its own. The mark's text carries the actual post(s),
  // not just a count — the point of marking a spike is answering "what did
  // I post that did this," right there on hover, with no click required.
  const xPostsByDay = new Map<string, { text: string; v: number }[]>();
  for (const p of xSnap?.posts.filter((p) => p.kind !== 'reply') ?? []) {
    const d = new Date(p.t).toISOString().slice(0, 10);
    const text = p.text.replace(/https:\/\/t\.co\/\S+/g, '').trim().replace(/^["“”']+|["“”']+$/g, '').trim().slice(0, 60);
    (xPostsByDay.get(d) ?? xPostsByDay.set(d, []).get(d)!).push({ text, v: p.v });
  }
  const xPostNotes = [...xPostsByDay.entries()].map(([day, posts]) => ({
    day,
    label: posts
      .sort((a, b) => b.v - a.v)
      .map((p) => `“${p.text}”${p.v > 0 ? ` (${p.v.toLocaleString('en-US')} views)` : ''}`)
      .join(' · '),
  }));
  const chartNotes = [...notes, ...recentPostNotes(), ...xPostNotes];

  return (
    <>
      <TrendsPanel
        days={data.days}
        weeks={data.weeklySearches}
        notes={chartNotes}
        google={(gsc?.daily ?? []).map((g) => ({ day: g.day, clicks: g.clicks }))}
      />

      <details className="mt-3">
        <summary className={fold}>
          {'Mark an event on the charts'}{notes.length > 0 && <>{' · '}{notes.length}{' marked'}</>}
        </summary>
        <p className="mt-1 text-xs text-gray-400">
          Posted a thread, gave a talk, shipped a change? Pin it to the day — a ◆ appears on every chart whose range includes it, so you can see what moved the lines. A newly published essay, and every day with a post on X, is marked automatically.
        </p>
        <div className="mt-3">
          <NotesEditor notes={notes} today={data.days[0].day} />
        </div>
      </details>

      {(freshInsights.length > 0 || freshJourney) && (
        <section className="mt-6 rounded-lg border border-gray-200 dark:border-gray-800 px-3 py-3 sm:px-4">
          <h2 className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Since yesterday</h2>
          {freshInsights.length > 0 && <InsightList insights={freshInsights} />}
          {freshJourney && (
            <div className="mt-2.5 pt-2.5 border-t border-gray-100 dark:border-gray-800">
              <p className="text-xs text-gray-400 mb-1">Most notable visit in the last day and a half:</p>
              <JourneyCard s={freshJourney} gsc={gsc} />
            </div>
          )}
        </section>
      )}

      {reach && (
        <XReachPanel
          impressions={reach.impressions}
          siteVisits={reach.siteVisits}
          followers={reach.followers}
          xShareOfReferred={reach.xShareOfReferred}
        />
      )}

      <section className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Latest searches</h2>
          <Link href="/analytics/searches" className="text-xs text-gray-500 underline">all searches →</Link>
        </div>
        <p className="mt-1 text-xs text-gray-400">Every kind, yours included, read live from the log. Times are Eastern.</p>
        <SearchList rows={fresh} data={data} />
      </section>

      <section className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Read most recently</h2>
          <Link href="/analytics/reading" className="text-xs text-gray-500 underline">reading →</Link>
        </div>
        <p className="mt-1 text-xs text-gray-400">Texts read at least halfway, for a minute and a half or more. Under each: what else that reader did in the same visit.</p>
        <ol className="mt-2 space-y-2.5 text-sm">
          {data.recentReads.slice(0, 25).map((r, i) => {
            const visit = sessionHref(data, r.sid, r.t);
            const s = visit ? sessionsById.get(visit.split('/').pop()!) : undefined;
            // One step per text: a text opened and then read shows once, as read.
            const raw = (s?.events ?? []).filter((e) => e.type === 'search' || e.type === 'read' || e.type === 'page');
            const readLabels = new Set(raw.filter((e) => e.type === 'read').map((e) => e.label));
            const path: typeof raw = [];
            for (const e of raw) {
              if (e.type === 'page' && readLabels.has(e.label)) continue;
              const last = path[path.length - 1];
              if (last && last.type === e.type && last.label === e.label) continue;
              path.push(e);
            }
            const reads = (s?.events ?? []).filter((e) => e.type === 'read').length;
            return (
              <li key={i}>
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="w-28 shrink-0 text-xs tabular-nums text-gray-400">{timeET.format(r.t)}</span>
                  {statsHref(r.href) ? (
                    <Link href={statsHref(r.href)!} className="min-w-0 break-words text-gray-900 dark:text-gray-100 hover:underline">{r.title}</Link>
                  ) : (
                    <span className="min-w-0 break-words text-gray-900 dark:text-gray-100">{r.title}</span>
                  )}
                  {reads > 1 && <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">{reads}{' texts read this visit'}</span>}
                  {visit && <Link href={visit} className="text-xs text-gray-500 underline">full path →</Link>}
                </div>
                {path.length > 1 && (
                  <p className="mt-0.5 sm:ml-[7.5rem] text-xs leading-relaxed text-gray-500 dark:text-gray-400 [overflow-wrap:anywhere]">
                    {path.slice(0, 12).map((e, j) => (
                      <span key={j}>
                        {j > 0 && <span className="text-gray-300 dark:text-gray-600">{' → '}</span>}
                        <span className={e.type === 'read' ? 'font-medium text-gray-700 dark:text-gray-300' : ''}>
                          {e.type === 'search' ? `searched “${e.label}”` : e.type === 'read' ? `read ${e.label}` : `opened ${e.label === '/' ? 'the home page' : e.label}`}
                        </span>
                      </span>
                    ))}
                    {path.length > 12 && <>{' → … '}{path.length - 12}{' more'}</>}
                  </p>
                )}
              </li>
            );
          })}
          {data.recentReads.length === 0 && <li className="text-gray-400">No completed reads logged yet.</li>}
        </ol>
      </section>

      <section className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Journeys this week</h2>
          <Link href="/analytics/journeys" className="text-xs text-gray-500 underline">all journeys →</Link>
        </div>
        <ol className="mt-3 space-y-3">
          {journeys.map((s) => <JourneyCard key={s.id} s={s} gsc={gsc} />)}
          {journeys.length === 0 && <li className="text-sm text-gray-400">No engaged visits in the last 7 days.</li>}
        </ol>
      </section>

      {digests.length > 0 && (
        <details className="mt-8">
          <summary className={fold}>
            {'Past weeks · '}{digests.length}{' weekly digest'}{digests.length === 1 ? '' : 's'}
          </summary>
          <ol className="mt-3 space-y-5">
            {digests.map((d) => (
              <li key={d.week}>
                <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{'Week to '}{dayLabel(d.week, true)}</div>
                <div className="mt-0.5 flex flex-wrap gap-x-4 text-xs tabular-nums text-gray-500 dark:text-gray-400">
                  {d.stats.map((st) => {
                    const p = st.prev > 0 ? Math.round(((st.cur - st.prev) / st.prev) * 100) : null;
                    return (
                      <span key={st.label}>
                        {st.label}{' '}{st.cur.toLocaleString('en-US')}
                        {p !== null && <>{' ('}{p > 0 ? '+' : ''}{p}{'%)'}</>}
                      </span>
                    );
                  })}
                </div>
                <ul className="mt-1.5 space-y-1 text-sm text-gray-700 dark:text-gray-300">
                  {d.lines.map((line, i) => <li key={i} className="break-words">{'· '}{line}</li>)}
                </ul>
              </li>
            ))}
          </ol>
        </details>
      )}

      <details className="mt-3">
        <summary className={fold}>Day-by-day table (last 30)</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm tabular-nums">
            <thead>
              <tr className={thead}>
                <th className="py-1.5 pr-3 font-normal">Day</th>
                <th className="py-1.5 pr-3 font-normal text-right">Readers</th>
                <th className="py-1.5 pr-3 font-normal text-right">All tabs</th>
                <th className="py-1.5 pr-3 font-normal text-right">Searches</th>
                <th className="py-1.5 pr-3 font-normal text-right">Opens</th>
                <th className="py-1.5 pr-3 font-normal text-right">Reads</th>
                <th className="py-1.5 pr-3 font-normal text-right">Follows</th>
                <th className="py-1.5 pr-0 font-normal text-right">Returns</th>
              </tr>
            </thead>
            <tbody>
              {d30.map((r) => (
                <tr key={r.day} className="border-b border-gray-100 dark:border-gray-900">
                  <td className="py-1.5 pr-3 whitespace-nowrap text-gray-700 dark:text-gray-300">{dayLabel(r.day, true)}</td>
                  <td className="py-1.5 pr-3 text-right text-gray-900 dark:text-gray-100">{fmt(r.readers)}</td>
                  <td className="py-1.5 pr-3 text-right text-gray-400">{fmt(r.uniq)}</td>
                  <td className="py-1.5 pr-3 text-right text-gray-700 dark:text-gray-300">{Math.max(0, r.searches - r.searchesMine) || '·'}</td>
                  <td className="py-1.5 pr-3 text-right text-gray-700 dark:text-gray-300">{r.opens || '·'}</td>
                  <td className="py-1.5 pr-3 text-right text-gray-700 dark:text-gray-300">{Math.max(0, r.reads - r.readsMine) || '·'}</td>
                  <td className="py-1.5 pr-3 text-right text-gray-700 dark:text-gray-300">{r.follows || '·'}</td>
                  <td className="py-1.5 pr-0 text-right text-gray-700 dark:text-gray-300">{r.returns || '·'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-gray-400 dark:text-gray-600">
          {'Days are UTC. Readers are people (see the note under the charts); “All tabs” is every browser tab that loaded a page and ran its script, most of them bots. Searches and reads leave yours out. Own counters since '}
          {data.activitySince}{'.'}
        </p>
      </details>

      <p className="mt-8 text-xs text-gray-500 dark:text-gray-400">
        {'Generated '}{timeET.format(data.generatedAt)}{' ET · all-time: '}{data.searchTotal.toLocaleString('en-US')}{' searches, '}
        {data.viewTotal.toLocaleString('en-US')}{' text views · '}
        <a className="underline" href="https://vercel.com/zack-bakers-projects/center-search-center/analytics" target="_blank" rel="noreferrer">Vercel Analytics</a>
        {' · '}
        <a className="underline" href="https://search.google.com/search-console?resource_id=sc-domain%3Acenter.study" target="_blank" rel="noreferrer">Search Console</a>
      </p>
    </>
  );
}
