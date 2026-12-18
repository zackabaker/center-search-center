import SearchActivity from '../SearchActivity';
import Link from 'next/link';
import { loadConsole } from '../load';
import { SearchList, loadFreshSearches } from '../fresh';
import { RoomHead, Unavailable, fold, sessionHref, share, sub, timeET } from '../ui';

// /analytics/searches — what readers type into the site's own search: every
// search day by day, the ones that opened nothing, the all-time terms, and
// the searches that name people.

export const dynamic = 'force-dynamic';

export default async function SearchesPage() {
  const data = await loadConsole();
  if (!data) return <Unavailable />;
  const { searchOutcome: so } = data;
  const fresh = await loadFreshSearches(1000);
  // What a search led to, where the console has worked it out (readers only).
  const outcomes = new Map<string, 'opened' | 'read'>();
  for (const d of data.searchDays) for (const it of d.items) if (it.out) outcomes.set(`${it.t}|${it.q}`, it.out);

  return (
    <>
      <RoomHead title="Searches">
        {'Every search on the site, newest first: keyword, meaning and AI questions, yours included (tagged “you”). Read live from the log each time this page loads. Times are Eastern. Showing the latest '}
        {fresh.length.toLocaleString('en-US')}{'.'}
      </RoomHead>
      <SearchActivity days={data.activityDays} detail />
      <SearchList rows={fresh} data={data} outcomes={outcomes} />

      <h2 id="no-click" className={sub}>Searched and left</h2>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        {so.searches - so.opened - so.stayed}{' of '}{so.searches}{' searches in 14 days ('}{share(so.searches - so.opened - so.stayed, so.searches)}
        {') ended with nothing opened and no sign the results were read. '}{so.opened}{' opened a result, a text or a concept page; '}{so.stayed}
        {' opened nothing but stayed to read the results, or asked the same words as an AI answer. Half-typed queries are left out. Time on the results page is recorded from 19 November 2026; before that it is a guess.'}
      </p>
      <ol className="mt-2 space-y-1 text-sm">
        {so.noClick.map((m) => (
          <li key={m.q} className="flex flex-wrap items-baseline gap-x-2">
            <span className="w-28 shrink-0 text-xs tabular-nums text-gray-400">{timeET.format(m.t)}</span>
            <span className="min-w-0 break-words text-gray-800 dark:text-gray-200">“{m.q}”</span>
            {m.times > 1 && <span className="text-xs text-gray-400">×{m.times}</span>}
            {m.results === 0 && <span className="text-xs text-rose-600 dark:text-rose-300">0 results</span>}
            {m.secs !== undefined && <span className="text-xs text-gray-400">left after {m.secs}s</span>}
            <a href={`/search?q=${encodeURIComponent(m.q)}`} className="text-xs text-gray-500 underline">try it →</a>
            <Link href={`/analytics/session/${m.id}`} className="text-xs text-gray-500 underline">visit →</Link>
          </li>
        ))}
        {so.noClick.length === 0 && <li className="text-gray-400">None in the window.</li>}
      </ol>

      <details className="mt-8">
        <summary className={fold}>All-time top 40 terms</summary>
        <ol className="mt-2 columns-2 gap-6 text-sm sm:columns-3">
          {data.termsAll.map((t) => (
            <li key={t.q} className="flex justify-between gap-2 break-inside-avoid">
              <span className="min-w-0 line-clamp-1 text-gray-800 dark:text-gray-200">{t.q}</span>
              <span className="tabular-nums text-gray-400">{t.n}</span>
            </li>
          ))}
        </ol>
      </details>

      <details className="mt-3">
        <summary className={fold}>{'People watch · '}{data.peopleHits.length}{' retained hits'}</summary>
        <p className="mt-1 text-xs text-gray-400">Every retained search that names you or the circle.</p>
        <ol className="mt-2 space-y-1 text-sm">
          {data.peopleHits.map((h, i) => {
            const href = sessionHref(data, h.sid, h.t);
            return (
              <li key={i} className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-xs tabular-nums text-gray-400 w-28 shrink-0">{timeET.format(h.t)}</span>
                <span className="rounded bg-rose-100 dark:bg-rose-900/40 px-1.5 py-0.5 text-xs text-rose-800 dark:text-rose-200">{h.term}</span>
                <span className="min-w-0 break-words text-gray-800 dark:text-gray-200">“{h.q}”</span>
                {h.mine && <span className="text-xs text-amber-600 dark:text-amber-300">you</span>}
                {href && <Link href={href} className="text-xs text-gray-500 underline">visit →</Link>}
              </li>
            );
          })}
          {data.peopleHits.length === 0 && <li className="text-gray-400">None recorded.</li>}
        </ol>
      </details>
    </>
  );
}
