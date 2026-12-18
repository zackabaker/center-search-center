import Link from 'next/link';
import { actionTotals, searchActions, type SearchAction } from '@/lib/search-events';

const keys = Object.keys(searchActions) as SearchAction[];
const seconds = (n: number | null) => n === null ? '—' : n.toFixed(1) + 's';

export default function SearchActivity({ days, detail = false }: {
  days: Record<string, number>[];
  detail?: boolean;
}) {
  const periods = [1, 7, 30].map(n => actionTotals(days.slice(0, n)));
  const week = periods[1];
  const stats = [
    ['Answers delivered', week.answers],
    ['First text', seconds(week.first)],
    ['Full answer', seconds(week.total)],
    ['Past answers reopened', week.count('history')],
    ['Links created', week.count('link')],
    ['Shared answers opened', week.count('received')],
  ];
  return (
    <section id="search-activity" className="my-6 border-y border-gray-200 py-4 dark:border-gray-800">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">AI answers and discovery · 7 days</h2>
        {!detail && <Link prefetch={false} href="/analytics/searches#search-activity" className="text-xs underline">All search activity →</Link>}
      </div>
      {week.count(...keys) ? (
        <dl className="my-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {stats.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-gray-500 dark:text-gray-400">{label}</dt>
              <dd className="text-xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      ) : <p className="my-2 text-sm">No search actions recorded this week yet.</p>}
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Counts include today (UTC) and exclude your activity and known bots. Delivery includes saved responses from the server.
        Times are averages for completed new generations. Repeat opens count each time. Tracking starts with this release.
      </p>
      {detail && (
        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-medium">Search choices, answer performance and sharing</summary>
          <table className="mt-2 w-full text-left text-sm tabular-nums">
            <thead><tr>
              <th scope="col">Action</th>
              {['Today', '7 days', '30 days'].map(label => <th key={label} scope="col" className="pl-2 text-right">{label}</th>)}
            </tr></thead>
            <tbody>
              {keys.map(key => (
                <tr key={key} className="border-t border-gray-100 dark:border-gray-900">
                  <th scope="row" className="py-1.5 font-normal">{searchActions[key]}</th>
                  {periods.map((p, i) => <td key={i} className="pl-2 text-right">{p.count(key)}</td>)}
                </tr>
              ))}
              {(['first', 'total'] as const).map(key => (
                <tr key={key} className="border-t border-gray-200 dark:border-gray-800">
                  <th scope="row" className="py-1.5 font-normal">{key === 'first' ? 'Mean time to first text' : 'Mean time to completion'}</th>
                  {periods.map((p, i) => <td key={i} className="pl-2 text-right">{seconds(p[key])}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </section>
  );
}
