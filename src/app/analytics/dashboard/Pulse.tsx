import { accessStats } from '../ai/access';
import SearchActivity from '../SearchActivity';
import Link from 'next/link';
import type { StudyData } from '../data';
import { QuietSearchList, type FreshSearch } from '../fresh';
import TrendChart from '../TrendChart';
import { pageTitle } from './report';

// The top of the dashboard: is it more or fewer people than yesterday, the
// daily lines, what readers searched, and where they spent their time (any
// page, not only texts). Readers only; the owner's own visits are left out.

const short = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const mins = (secs: number) => (secs < 60 ? `${secs}s` : secs < 3600 ? `${Math.round(secs / 60)} min` : `${(secs / 3600).toFixed(1)} h`);

function Stat({ label, now, was, wasLabel, coverage }: { coverage?: string; label: string; now: number; was: number; wasLabel: string }) {
  const diff = now - was;
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</p>
      <p className="mt-0.5 text-3xl font-semibold tabular-nums text-gray-900 dark:text-gray-100">{now}</p>
      {coverage ? <p className="text-xs text-gray-500">{coverage}</p> : <p className={`text-xs tabular-nums ${diff > 0 ? 'text-emerald-700 dark:text-emerald-400' : diff < 0 ? 'text-red-700 dark:text-red-400' : 'text-gray-500'}`}>
        {diff > 0 ? `▲ ${diff} more than ` : diff < 0 ? `▼ ${-diff} fewer than ` : 'same as '}{wasLabel}{' ('}{was}{')'}
      </p>}
    </div>
  );
}

export default function Pulse({ data, fresh }: { data: StudyData; fresh: FreshSearch[] }) {
  const days = data.days;
  const [today, yest, before] = days;
  if (!today || !yest || !before) return null;
  const readers = (d: typeof today) => d.readers ?? 0;
  const searches = (d: typeof today) => Math.max(0, d.searches - d.searchesMine);
  const reads = (d: typeof today) => Math.max(0, d.reads - d.readsMine);
  const week = days.slice(1, 8);
  const avg = Math.round(week.reduce((n, d) => n + readers(d), 0) / Math.max(1, week.length));

  // Complete days only, oldest first: today is still filling in.
  const series = days.slice(1, 31).filter((d) => d.readers != null).reverse();
  const pct = (f: (d: typeof today) => number) => {
    const a = days.slice(1, 8).reduce((n, d) => n + f(d), 0);
    const b = days.slice(8, 15).reduce((n, d) => n + f(d), 0);
    return b > 0 ? Math.round(((a - b) / b) * 100) : null;
  };
  const chart = (title: string, f: (d: typeof today) => number, colorClass: string) => (
    <TrendChart
      title={title}
      points={series.map((d) => ({ label: short(d.day), value: f(d) }))}
      colorClass={colorClass}
      headline={String(days.slice(1, 8).reduce((n, d) => n + f(d), 0))}
      deltaPct={pct(f)}
      deltaVs="the 7 days before"
    />
  );

  // Active time per page over the last seven days, from each visit's trail.
  const since = data.generatedAt - 7 * 86400000;
  const spent = new Map<string, { secs: number; visits: number; longest: number; longestId: string }>();
  for (const s of data.allSessions) {
    if (!s.human || s.mine || s.crawler || s.start < since || !s.times) continue;
    for (const [path, t] of Object.entries(s.times)) {
      if (t.secs < 5) continue;
      const row = spent.get(path) ?? { secs: 0, visits: 0, longest: 0, longestId: '' };
      row.secs += t.secs; row.visits += 1;
      if (t.secs > row.longest) { row.longest = t.secs; row.longestId = s.id; }
      spent.set(path, row);
    }
  }
  const pages = [...spent.entries()].sort((a, b) => b[1].secs - a[1].secs).slice(0, 12);
  const h2 = 'text-sm font-semibold text-gray-800 dark:text-gray-200';

  return (
    <section className="mb-10 border-b border-gray-300 pb-8 dark:border-gray-700">
      <div className="grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-4">
        <Stat label="Readers yesterday" now={readers(yest)} was={readers(before)} wasLabel="the day before" />
        <Stat label="Readers today so far" now={readers(today)} was={avg} wasLabel="a full average day" />
        <Stat label="Searches yesterday" now={searches(yest)} was={searches(before)} wasLabel="the day before" />
        <Stat label="Texts read yesterday" now={reads(yest)} was={reads(before)} wasLabel="the day before" />
      </div>

      {series.length >= 2 && (
        <div className="mt-8 grid gap-x-8 gap-y-8 lg:grid-cols-3">
          {chart('Readers / day', readers, 'text-[#1b4f6e] dark:text-[#7fb2d0]')}
          {chart('Searches / day', searches, 'text-[#6250d6] dark:text-[#9085e9]')}
          {chart('Texts read / day', reads, 'text-[#2f7d4f] dark:text-[#7cc79a]')}
        </div>
      )}
      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
        A reader is a visit that tapped, typed or moved. Search totals include unconfirmed visits. Days are UTC. The large number on each chart is the last seven complete days.{' '}
        <Link prefetch={false} href="/analytics/history" className="underline">All trends →</Link>
      </p>

      <section className="my-7 border-y border-gray-200 py-5 dark:border-gray-800">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className={h2}>AI access · last 7 complete days</h2>
          <Link prefetch={false} className="text-xs underline" href="/analytics/ai">Requests, clients and crawlers →</Link>
        </div>
        {data.access ? <div className="mt-4 grid grid-cols-2 gap-5 sm:grid-cols-3">
          {accessStats(data.access.daily).map(s => (
            <Stat key={s.label} label={s.label} now={s.cur} was={s.prev} wasLabel="the previous week" coverage={s.coverage} />
          ))}
        </div> : <p className="mt-2 text-sm">AI activity unavailable.</p>}
        <p className="mt-3 text-xs text-gray-500">Only referrals with reader input count toward readership. A single question may trigger several requests.</p>
      </section>

      <div className="mt-8 grid gap-x-10 gap-y-8 lg:grid-cols-2">
        <div>
          <div className="flex items-baseline justify-between">
            <h2 className={h2}>What people searched</h2>
            <Link prefetch={false} href="/analytics/searches" className="text-xs text-gray-500 underline">all searches →</Link>
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Only visits with recorded input. Times beside searches show the last activity that followed.</p>
          <QuietSearchList rows={fresh} data={data} cap={12} />
        </div>
        <div>
          <h2 className={h2}>Where people spent time, last 7 days</h2>
          {pages.length === 0 ? (
            <p className="mt-2 text-sm text-gray-500">Nothing timed yet.</p>
          ) : (
            <ol className="mt-2 text-sm">
              {pages.map(([path, r]) => (
                <li key={path} className="flex items-baseline justify-between gap-3 border-b border-gray-100 py-1.5 dark:border-gray-900">
                  {path === '/ask/shared' ? <span>{pageTitle(path)}</span> : <Link prefetch={false} href={path} className="min-w-0 truncate text-gray-900 hover:underline dark:text-gray-100">{pageTitle(path)}</Link>}
                  <span className="shrink-0 text-xs tabular-nums text-gray-500 dark:text-gray-400">
                    {mins(r.secs)}{' · '}{r.visits}{r.visits === 1 ? ' visit' : ' visits'}{' · '}
                    <Link prefetch={false} href={`/analytics/session/${r.longestId}`} className="underline">longest {mins(r.longest)}</Link>
                  </span>
                </li>
              ))}
            </ol>
          )}
          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
            Active time only: the tab in front and the reader doing something. Texts are timed from Dec 9; every other page, such as Companies, from Dec 17.
          </p>
        </div>
      </div>
      <SearchActivity days={data.activityDays} />
    </section>
  );
}
