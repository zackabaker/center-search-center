import Link from 'next/link';
import { loadConsole } from '../load';
import { Unavailable, share } from '../ui';
import { series, dayLabel, visitReport, pageReport, signed } from '../dashboard/report';
import { Growth, Pages } from '../dashboard/Charts';
import style from '../dashboard/dashboard.module.css';

export const dynamic = 'force-dynamic';

function Panel({
  title,
  link,
  label,
  children,
}: {
  title: string;
  link: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <section className={style.panel}>
      <div className={style.heading}>
        <h2>{title}</h2>
        <Link prefetch={false} href={'/analytics/' + link}>
          {label} →
        </Link>
      </div>
      {children}
    </section>
  );
}
function headline(row: ReturnType<typeof series>[number]) {
  if (row.current === null) return 'Daily activity data is incomplete';
  if (row.prior === null) return `${row.total} active tabs per day`;
  if (row.current === row.prior) return 'Daily activity held steady';
  if (!row.prior) return `Daily activity rose from zero to ${row.total}`;
  const movement = row.current > row.prior ? 'grew' : 'fell';
  const pct = Math.abs((100 * (row.current - row.prior)) / row.prior);
  return `Daily activity ${movement} ${pct < 1 ? 'less than 1' : Math.round(pct)}%`;
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const [data, params] = await Promise.all([loadConsole(), searchParams]);
  if (!data?.days.length) return <Unavailable />;
  const n = params.days === '28' ? 28 : params.days === '14' ? 14 : 7;
  const days = data.days;
  const end = Date.parse(days[0].day + 'T00:00:00Z');
  const totals = series(days, n),
    [audience, reads] = totals;
  const range = (offset: number) => `${dayLabel(days[offset + n].day)} – ${dayLabel(days[offset + 1].day)}`;
  const visits = visitReport(data.allSessions, end, n, data.trailStart);
  const pages = pageReport(data.activityDays, n);
  const compare = audience.prior !== null && audience.current !== null;
  const best = pages.mostRead[0];
  const ref = visits.sources.find((s) => s.visits > 0 && s.name !== 'Direct / unknown');
  const example = visits.queries[0];
  const period = visits.partial
    ? `Available visits since ${dayLabel(new Date(data.trailStart).toISOString().slice(0, 10))}.`
    : '';
  const notes = pages.cold.length + visits.missing.length + visits.retries.length;
  const readDelta = reads.current !== null && reads.prior !== null ? reads.current - reads.prior : null;
  return (
    <div className={style.dashboard}>
      <div className={style.top}>
        <span>
          {range(0)} vs. {range(n)} · complete days, UTC
        </span>
        <nav className={style.range} aria-label="Reporting period">
          {[7, 14, 28].map((d) => (
            <Link
              key={d}
              prefetch={false}
              href={`/analytics/daily?days=${d}`}
              aria-current={n === d ? 'page' : undefined}
            >
              {d} days
            </Link>
          ))}
        </nav>
      </div>
      <h1 className={style.headline}>{headline(audience)}</h1>
      <p className={style.subhead}>
        {compare && (
          <>
            Daily active tabs averaged {audience.total}, compared with {audience.baseline}.{' '}
          </>
        )}
        {readDelta !== null && (
          <>
            {readDelta
              ? `Sustained reads ${readDelta > 0 ? 'rose' : 'fell'} from ${reads.baseline} to ${reads.total}.`
              : `Sustained reads held at ${reads.total}.`}{' '}
          </>
        )}
        {!compare && 'Confirmed activity tracking began Nov 18, 2026. Only complete periods are compared.'}
      </p>
      <Growth key={n} totals={totals} />
      <div className={style.today}>
        <b>Today so far</b>
        <span>{audience.today ?? '—'} active tabs</span>
        <span>{totals[2].today ?? '—'} searches</span>
        <span>{reads.today ?? '—'} reads</span>
        <small>As of {new Date(data.generatedAt).toISOString().slice(11, 16)} UTC</small>
      </div>
      {visits.recent.length > 0 && (
        <p className={style.note}>
          Latest searches ·{' '}
          {visits.recent.slice(0, 3).map((q, i) => (
            <span key={i}>
              {i ? ' · ' : ''}
              <Link prefetch={false} href={`/analytics/session/${q.id}`}>
                {q.q.slice(0, 90)}
              </Link>
            </span>
          ))}
        </p>
      )}
      <p className={style.note}>
        An active tab registered input and counts once per day. A sustained read requires 50% scroll depth and 90
        seconds. Starting Dec 12, only active time counts. {period}
      </p>
      <div className={style.grid}>
        <Panel title="What’s resonating" link="reading" label="Reading">
          {audience.current === null && (
            <p className={style.note}>View counts only include days with confirmed activity tracking.</p>
          )}
          {best && (
            <p className={style.note}>
              <strong>{best.title}</strong>{' '}led with {best.reads} sustained {best.reads === 1 ? 'read' : 'reads'}
              {compare && best.reads > best.lastReads ? `, up from ${best.lastReads}` : ''}.
            </p>
          )}
          <Pages
            key={n}
            ranking={{
              mostViewed: pages.mostViewed.slice(0, 7),
              mostRead: pages.mostRead.slice(0, 7),
              rising: pages.rising.slice(0, 7),
            }}
            comparable={compare}
          />
        </Panel>
        <Panel title="What people search" link="searches" label="All searches">
          <p className={style.note}>
            {visits.hits ? (
              <>
                In recorded visits, readers opened a result or page after {visits.opened} of {visits.hits} searches
                ({share(visits.opened, visits.hits)}). Select a query to see the visit.
              </>
            ) : (
              'No searches with a recorded visit in this window.'
            )}
          </p>
          {visits.queries.slice(0, 7).map((q) => (
            <div className={style.query} key={q.q + q.mode}>
              <div>
                <Link prefetch={false} href={`/analytics/session/${q.session}`}>
                  {q.q}
                </Link>
                <span>{q.count} ×</span>
              </div>
              <small>
                {q.mode} · {q.opened} opened · {q.read} sustained {q.read === 1 ? 'read' : 'reads'}{' '}
                {q.zero > 0 && ` · ${q.zero} without results`}
              </small>
            </div>
          ))}
          {example && visits.queries.length > 7 && (
            <p className={style.note}>
              {visits.queries.length} distinct queries and modes in the available visits.
            </p>
          )}
        </Panel>
      </div>
      <div className={style.grid}>
        <Panel title="Where readers come from" link="sources" label="Sources">
          <p className={style.note}>
            {ref ? `${ref.name} was the largest known source. ` : ''}
            {visits.reading} of {visits.visits} visits included a sustained read. {visits.multi} reached another
            page.
          </p>
          {visits.sources.slice(0, 7).map((s) => (
            <div className={style.source} key={s.name}>
              <div>
                <strong>{s.name}</strong>
                <span>
                  {s.visits} {s.visits === 1 ? 'visit' : 'visits'}{' '}
                  {visits.compare && ` (${signed(s.visits - s.previous)})`}
                </span>
              </div>
              <div className={style.line}>
                <span style={{ width: (100 * s.visits) / Math.max(1, visits.sources[0].visits) + '%' }} />
              </div>
              <small>
                {s.continued} went further · {s.read} read a text {s.visits > 0 && ` (${share(s.read, s.visits)})`}
                {s.first && ` · Top entry — ${s.first}`}
              </small>
            </div>
          ))}
          {!visits.visits && <p className={style.empty}>No visits with recorded input in this period.</p>}
          <p className={style.note}>
            Direct / unknown includes visits with no referrer.{' '}
            {visits.compare ? 'Changes are in visits.' : 'Earlier visit history is incomplete.'}
          </p>
        </Panel>
        <Panel title="From question to text" link="journeys" label="Journeys">
          <p className={style.note}>
            The first archive page opened after a search. Select a query to follow the rest of that visit.
          </p>
          {visits.traces.slice(0, 5).map((t, i) => (
            <div className={style.trace} key={i}>
              <p>
                <Link prefetch={false} href={`/analytics/session/${t.id}`}>
                  “{t.q}”
                </Link>
              </p>
              <Link prefetch={false} href={t.path.startsWith('/post/') ? '/analytics' + t.path : t.path}>
                → {t.title}
              </Link>
              <small>
                {t.read ? 'Sustained read' : 'Opened'}
                {t.next && ` · Next search “${t.next}”`}
              </small>
            </div>
          ))}
          {!visits.traces.length && (
            <p className={style.empty}>No search could be matched to a destination in this window.</p>
          )}
        </Panel>
      </div>
      <div className={style.grid}>
        <Panel title="Where readers get stuck" link="opportunities" label="Dead ends">
          <p className={style.note}>
            These are leads to investigate. A reader can find an answer on the results page.
          </p>
          {visits.missing.slice(0, 4).map((t) => (
            <div className={style.issue} key={t.mode + t.q}>
              <b>{t.zero}</b>
              <div>
                <Link prefetch={false} href={`/analytics/session/${t.missId}`}>
                  {t.q}
                </Link>
                <small>Searches with zero results</small>
              </div>
            </div>
          ))}
          {visits.retries.slice(0, 3).map((t) => (
            <div className={style.issue} key={t.mode + t.q}>
              <b>{t.refined}</b>
              <div>
                <Link prefetch={false} href={`/analytics/session/${t.retryId}`}>
                  {t.q}
                </Link>
                <small>Another query within five minutes without a recorded open</small>
              </div>
            </div>
          ))}
          {pages.cold.slice(0, 3).map((p) => (
            <div className={style.issue} key={p.path}>
              <b>{p.views}</b>
              <div>
                <Link prefetch={false} href={'/analytics' + p.path}>
                  {p.title}
                </Link>
                <small>Views with no sustained reads in this period</small>
              </div>
            </div>
          ))}
          {!notes && (
            <p className={style.empty}>
              No empty or quickly revised searches, or texts with 10+ views and no sustained reads, in the
              available data.
            </p>
          )}
        </Panel>
        <Panel title="What readers do next" link="retention" label="Retention">
          <p className={style.note}>
            {visits.activations} saves, listens and share presses in recorded visits. These link clicks show how
            readers move between pages.
          </p>
          {pages.steps.map(([label, n]) => (
            <div key={label} className={style.source}>
              <div>
                <strong>{label}</strong>
                <span>{n} clicks</span>
              </div>
              <div className={style.line}>
                <span style={{ width: (100 * n) / pages.steps[0][1] + '%' }} />
              </div>
            </div>
          ))}
          {!pages.steps.length && (
            <p className={style.empty}>
              Link tracking is new. Counts will appear here after the first complete day with clicks.
            </p>
          )}
          <p className={style.note}>
            <Link href="/analytics/retention" prefetch={false}>
              See return rates, tagged links and concept activity →
            </Link>
          </p>
        </Panel>
      </div>
      <details className={style.foot}>
        <summary>How these numbers are counted</summary>
        <p className={style.note}>
          The comparison excludes today. One person can use several active tabs. Page views count opens in those
          tabs. Return days count return signals once per browser per day after a gap of 1–30 days. Older reads
          used elapsed time until Dec 12, 2026. Short texts can take less than 90 seconds. Your marked activity is
          excluded.
        </p>
        <p className={style.note}>
          Search totals use daily counters after automated bursts are filtered. The tables use the available visit
          histories, excluding likely crawlers and typing prefixes. A 30-minute gap starts another visit. A search
          gets credit for an open within ten minutes and for a read of that destination within 30 minutes, before
          another query. This shows observed behavior only. {period}
        </p>
        <p className={style.note}>
          Clicks between sections and passage saves are new signals. Share presses include Discover shares. A press
          alone cannot confirm a completed share.
        </p>
      </details>
    </div>
  );
}
