import { getKV } from '@/lib/kv';
import { DAY, monday, milestones } from '@/lib/reading-cohorts';
import { loadConsole } from '../load';
import { RoomHead, Unavailable, sub, share } from '../ui';
import { metrics, ranked } from '../dashboard/metrics';
import LinkBuilder from '../dashboard/LinkBuilder';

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
  const stats = await pipe.exec<(Record<string, number> | null)[]>().catch(() => null);
  const m = metrics(data.allSessions, now),
    prev = metrics(data.allSessions, now - 7 * DAY);
  const month = metrics(data.allSessions, now, 30);
  const mature = weeks
    .flatMap((w, i) => {
      const row = stats?.[i];
      return today >= w + 37 && row?.new ? [{ w, n: Number(row.new), returned: Number(row.d30 ?? 0) }] : [];
    })
    .slice(0, 4);
  const eligible = mature.reduce((sum, c) => sum + c.n, 0),
    retained = mature.reduce((sum, c) => sum + c.returned, 0);
  return (
    <>
      <RoomHead title="Retention and campaigns">
        Return rates, concept visits and tagged links. Detailed sequences cover the available visit history within
        each date range.
      </RoomHead>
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
            <b>{c.name.replaceAll('-', ' ')}</b>{' '}· {c.searches} searches · {c.opens} opens · {c.reads} reads ·{' '}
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
