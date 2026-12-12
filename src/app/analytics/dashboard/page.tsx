import { getKV } from '@/lib/kv';
import { DAY, monday, milestones } from '@/lib/reading-cohorts';
import { loadConsole } from '../load';
import { RoomHead, Unavailable, sub, share } from '../ui';
import { metrics, ranked } from './metrics';
import LinkBuilder from './LinkBuilder';
import { readCitations } from '@/lib/ai-citations';

export const dynamic = 'force-dynamic';
const date = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);
const table =
  'w-full text-left text-sm tabular-nums [&_td]:p-2 [&_th]:p-2 [&_tr]:border-b [&_tr]:border-current/15';

export default async function Dashboard() {
  const data = await loadConsole();
  const kv = getKV();
  if (!data || !kv) return <Unavailable />;
  const now = data.generatedAt,
    today = Math.floor(now / DAY);
  const weeks = Array.from({ length: 18 }, (_, i) => monday(today) - 7 * i);
  const pipe = kv.pipeline();
  for (const w of weeks) pipe.hgetall(`cohort:${w}`);
  const [stats, ai] = await Promise.all([
    pipe.exec<(Record<string, number> | null)[]>().catch(() => null),
    readCitations(),
  ]);
  const m = metrics(data.allSessions, now),
    prev = metrics(data.allSessions, now - 7 * DAY);
  const month = metrics(data.allSessions, now, 30);
  const checks = ai.checks.filter((c) => !c.error);
  const mature = weeks
    .flatMap((w, i) => {
      const row = stats?.[i];
      return today >= w + 37 && row?.new ? [{ w, n: Number(row.new), returned: Number(row.d30 ?? 0) }] : [];
    })
    .slice(0, 4);
  const eligible = mature.reduce((sum, c) => sum + c.n, 0),
    retained = mature.reduce((sum, c) => sum + c.returned, 0);
  const cards = [
    ['Active hours', m.hours.toFixed(2), prev.hours.toFixed(2)],
    ['Visits', m.visits, prev.visits],
    [
      'Median active time',
      m.median === null ? '—' : m.median + 's',
      prev.median === null ? '—' : prev.median + 's',
    ],
    ['Sustained reads', m.reads, prev.reads],
    ['3+ texts read', m.deep, prev.deep],
    ['Search → read', share(m.converted, m.searches), share(prev.converted, prev.searches)],
    ['Concept visits', m.explored, prev.explored],
    ['Passages saved', m.saves, prev.saves],
    ['Share presses', m.shares, prev.shares],
  ];
  const first = Math.min(now, ...data.allSessions.filter((s) => s.kind === 'live').map((s) => s.start));
  return (
    <>
      <RoomHead title="Reading dashboard">
        Last seven days against the seven before. Each visit starts in the period shown. Only reader visits with an
        input signal are included.
      </RoomHead>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-px bg-current/10 my-5">
        {cards.map(([title, value, old]) => (
          <div
            key={title}
            className={`p-3 bg-[var(--background)] ${title === 'Share presses' ? 'col-span-2 sm:col-span-1' : ''}`}
          >
            <div className="text-xs">{title}</div>
            <strong className="text-2xl tabular-nums">{value}</strong>{' '}
            <small className="opacity-65">prior {old}</small>
          </div>
        ))}
      </div>
      <p className="text-sm">
        Live trails start {date(Math.floor(first / DAY))}. Earlier windows may be partial. Median includes timed
        visits only. A search counts once for a read in the next 30 minutes before another search. A sustained read
        requires 90 active seconds and half the article. Older reads used elapsed time.
      </p>
      <p className="my-3 text-sm">
        <a className="underline" href="/analytics/ai">
          Claude cited the archive in {checks.filter((c) => c.cited).length} of {checks.length} latest successful
          checks
        </a>{' '}
        ·{' '}
        <a className="underline" href="/analytics/sources">
          Google visibility
        </a>
      </p>
      <h2 className={sub}>Return to the archive</h2>
      <p className="mt-3 text-sm">
        {eligible ? (
          <>
            <strong>
              {retained} of {eligible} ({share(retained, eligible)})
            </strong>{' '}
            first measured browsers returned within 30 days across the last {mature.length} mature cohorts.
          </>
        ) : (
          'The 30-day return rate will appear after the first cohort has had a full 30 days to return.'
        )}
      </p>
      <p className="my-2 text-sm">
        Active counts browsers with input that week. New means first measured since tracking began. Returns use
        that cohort as denominator. D7 and D30 count a later day within each window. W1–12 count the indicated
        calendar week. Monday UTC. Clearing storage resets the count. Incomplete windows show a dash.
      </p>
      {stats?.some(Boolean) ? (
        <div className="overflow-x-auto">
          <table className={table}>
            <thead>
              <tr>
                {['Week', 'Active', 'New', 'D7', 'D30', ...milestones.map((n) => 'W' + n)].map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weeks.map((w, i) => {
                const row = stats[i];
                if (!row) return null;
                const n = Number(row.new || 0);
                return (
                  <tr key={w}>
                    <td className="whitespace-nowrap">{date(w)}</td>
                    <td>{row.active || 0}</td>
                    <td>{n}</td>
                    {[7, 30, ...milestones].map((k, j) => {
                      const hits = Number(row[(j < 2 ? 'd' : 'w') + k] || 0);
                      return (
                        <td key={j}>
                          {today >= w + 7 + (j < 2 ? k : 7 * k) && n ? (
                            <>
                              {share(hits, n)} <small>({hits})</small>
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p>{stats ? 'Waiting for the first measured week.' : 'Cohorts temporarily unavailable.'}</p>
      )}
      <h2 className={sub}>Concepts · last 30 days</h2>
      <p className="text-sm my-2">
        Open a row for the preceding texts and next texts. A save, share or read is credited to the concept only on
        its page or the first text opened directly from it. Searches match the guide vocabulary.
      </p>
      {month.concepts.map((c) => (
        <details key={c.name} className="border-t border-current/15 py-2 text-sm">
          <summary className="cursor-pointer">
            <b>{c.name.replaceAll('-', ' ')}</b> · {c.searches} searches · {c.opens} opens · {c.reads} reads ·{' '}
            {c.saves} saves · {c.shares} shares
          </summary>
          <p>
            Opens this week {m.concepts.find((a) => a.name === c.name)?.opens || 0} · prior week{' '}
            {prev.concepts.find((a) => a.name === c.name)?.opens || 0}
          </p>
          {[c.origins, c.destinations].map((map, i) => (
            <div key={i}>
              {i ? 'Next' : 'From'}{' '}
              {ranked(map)
                .slice(0, 8)
                .map(([path, n]) => (
                  <a key={path} className="underline ml-2" href={path}>
                    {path.slice(6)} ({n})
                  </a>
                ))}
              {!map.size && '—'}
            </div>
          ))}
        </details>
      ))}
      {!month.concepts.length && 'No concept activity in the window.'}
      <h2 className={sub}>Reading sequences · last 30 days</h2>
      <ol className="text-sm space-y-2 mt-2">
        {month.journeys.slice(0, 12).map(([path, n]) => (
          <li key={path}>
            {n} × {path}
          </li>
        ))}
      </ol>
      {!month.journeys.length && 'No multi-page reading sequences yet.'}
      <h2 className={sub}>Campaigns · last 30 days</h2>
      <p className="text-sm">First page of a tab only. Counts activity during the arrival visit.</p>
      <LinkBuilder />
      {month.campaigns.map((c) => (
        <p className="text-sm break-words" key={c.name}>
          {c.name} · {c.visits} visits · {c.reads} reads · {c.saves} saves · {c.shares} shares
        </p>
      ))}
      {!month.campaigns.length && 'No tagged arrivals yet.'}
    </>
  );
}
