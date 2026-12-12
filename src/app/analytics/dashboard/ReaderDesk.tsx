'use client';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import type { Growth, Path } from './paths';
import type { pageReport } from './report';
import css from './desk.module.css';

const measures = ['Visits that went further', 'Searches and questions', 'Texts read for 90s+', 'Return visits'];
function Trends({ trend }: { trend: Growth }) {
  const [monthly, choose] = useState(false);
  const [metric, select] = useState(0);
  const [now, previous] = monthly ? trend.months : trend.weeks;
  // Keep missing weeks within the series visible, but skip dates before a
  // measure existed. No blank half of a chart at the start of tracking.
  const history = trend.weeks.slice().reverse();
  const first = history.findIndex((w) => w.values[metric] !== null);
  const series = history.slice(Math.max(0, first));
  const max = Math.max(1, ...series.map((w) => w.values[metric] ?? 0));
  return (
    <section className={css.trend}>
      <div className={css.heading}>
        <h2>Growth</h2>
        <div className={css.period}>
          {['Week', 'Month'].map((name, i) => (
            <button
              type="button"
              key={name}
              aria-pressed={monthly === !!i}
              onClick={() => {
                choose(!!i);
                const pair = i ? trend.months : trend.weeks.slice(0, 2);
                if (pair.some((w) => w.values[metric] === null)) {
                  const available = measures.findIndex((_, m) => pair.every((w) => w.values[m] !== null));
                  if (available >= 0) select(available);
                }
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <p className={css.hint}>
        {now.label} vs. {previous.label} · UTC
      </p>
      <div className={css.comparison}>
        <span>Measure</span>
        <span>Prior</span>
        <span>Now</span>
        <span>Change</span>
      </div>
      {measures.map((name, i) => {
        const a = previous.values[i],
          b = now.values[i],
          delta = a === null || b === null ? null : b - a;
        return (
          <button
            type="button"
            key={name}
            className={css.comparison}
            aria-pressed={metric === i}
            onClick={() => select(i)}
          >
            <span>{name}</span>
            <span>{a ?? '—'}</span>
            <b>{b ?? '—'}</b>
            <span className={delta === null || delta === 0 ? '' : delta > 0 ? css.up : css.down}>
              {delta === null ? '—' : delta > 0 ? '+' + delta : delta}
            </span>
          </button>
        );
      })}
      <p className={css.hint}>
        {
          [
            'A visit went further if someone opened a second page, searched, clicked a result or read a text.',
            'Includes keyword searches, searches by meaning and Ask questions. A visit can include several.',
            'Each counted text reached at least halfway down the page and 90 seconds of reading time.',
            'A browser came back after 1–30 days. Each browser counts at most once per day.',
          ][metric]
        }
      </p>
      {monthly ? (
        <div className={css.months}>
          {[previous, now].map((r) => {
            const n = r.values[metric];
            return (
              <div key={r.label}>
                <small>{r.label}</small>
                <div>
                  <i
                    style={{
                      width:
                        (100 * (n ?? 0)) / Math.max(1, previous.values[metric] ?? 0, now.values[metric] ?? 0) +
                        '%',
                    }}
                  />
                </div>
                <b>{n ?? '—'}</b>
              </div>
            );
          })}
        </div>
      ) : (
        <figure>
          <figcaption>Week starting · {measures[metric].toLowerCase()}</figcaption>
          <div className={css.plot}>
            {series.map((w) => {
              const n = w.values[metric];
              return (
                <div key={w.label} title={w.label} aria-label={w.label + ' · ' + (n ?? 'unavailable')}>
                  <span>{n ?? '—'}</span>
                  <i style={{ height: n ? (n * 55) / max + 'px' : '1px' }} />
                  <small>{w.label.split(' – ')[0]}</small>
                </div>
              );
            })}
          </div>
        </figure>
      )}
      {(monthly ? [now, previous] : series).some((w) => w.values.includes(null)) && (
        <p className={css.hint}>A dash means tracking was incomplete. One reader can make several visits.</p>
      )}
      {trend.spike && !monthly && <p>{trend.spike}</p>}
      <div className={css.more}>
        <Link prefetch={false} href="/analytics/history">
          Original overview →
        </Link>
        <Link prefetch={false} href="/analytics/daily">
          Daily detail →
        </Link>
      </div>
    </section>
  );
}

const filters = ['Questions', 'Reading', 'Returning', 'Possible gaps', 'All visits'] as const;
type Filter = (typeof filters)[number] | 'Search or read';
function Trail({ row, related }: { row: Path; related: () => void }) {
  const [open, toggle] = useState(false);
  const first = row.steps.findIndex((s) => s.query);
  const long = row.steps.length > 6;
  const start = open || !long || first < 2 ? 0 : Math.min(first - 1, row.steps.length - 6);
  const displayed = open ? row.steps : row.steps.slice(start, start + 6);
  return (
    <article className={css.visit}>
      <header>
        <span>{row.when} ET</span>
        <b>{row.source}</b>
        {row.device && <span>{row.device}</span>}
        {row.status && <em>{row.status}</em>}
      </header>
      {start > 0 && (
        <button type="button" className={css.jump} onClick={() => toggle(true)}>
          Show {start} earlier {start === 1 ? 'step' : 'steps'}
        </button>
      )}
      <ol>
        {displayed.map((step, i) => (
          <li key={start + i} className={step.query ? css.question : undefined}>
            <span>{step.action}</span>
            <div>
              {step.query ? (
                <Link href={'/analytics/session/' + row.id} prefetch={false}>
                  “{step.label}”
                </Link>
              ) : step.url ? (
                <Link href={step.url} prefetch={false}>
                  {step.label}
                </Link>
              ) : (
                step.label
              )}
              {step.answer && (
                <details className={css.answer}>
                  <summary>Matching Ask answer</summary>
                  <p>Same question recorded within three minutes. The logs do not share a question ID.</p>
                  <div>{step.answer}</div>
                </details>
              )}
              {step.note && <small className={step.issue ? css.down : undefined}>{step.note}</small>}
            </div>
          </li>
        ))}
      </ol>
      <footer>
        {long && (
          <button type="button" aria-expanded={open} onClick={() => toggle(!open)}>
            {open ? 'Collapse' : 'All ' + row.steps.length + ' steps'}
          </button>
        )}
        {row.related > 0 && (
          <button type="button" onClick={related}>
            {row.related} other {row.related === 1 ? 'visit' : 'visits'} in this tab
          </button>
        )}
        {row.truncated && <span>Partial record</span>}
        <Link href={'/analytics/session/' + row.id} prefetch={false}>
          Visit timeline →
        </Link>
      </footer>
    </article>
  );
}

type Props = {
  rows: Path[];
  since: string;
  trend: Growth;
  top: ReturnType<typeof pageReport>['mostRead'];
  children: ReactNode;
};
export default function ReaderDesk({ rows, since, trend, top, children }: Props) {
  const [filter, set] = useState<Filter>(rows.some((r) => r.searched) ? 'Questions' : 'All visits');
  const [term, search] = useState('');
  const [source, from] = useState('');
  const [group, focusGroup] = useState('');
  const [selected, focusText] = useState('');
  const [limit, show] = useState(8);
  const sources = new Map<string, number>();
  const origins = new Map<string, number>();
  for (const r of rows)
    if (r.source !== 'Direct / unknown' && (r.read || r.searched))
      origins.set(r.source, (origins.get(r.source) ?? 0) + 1);
  for (const r of rows) sources.set(r.source, (sources.get(r.source) ?? 0) + 1);
  const text = term.trim().toLowerCase();
  const matches = rows.filter((r) => {
    if ((group && group !== r.key) || (source && source !== r.source)) return false;
    if (selected && !r.steps.some((s) => s.url === selected)) return false;
    if (text && ![r.source, r.status, ...r.steps.map((s) => s.label)].some((v) => v.toLowerCase().includes(text)))
      return false;
    switch (filter) {
      case 'Search or read':
        return r.searched || r.read;
      case 'Questions':
        return r.searched;
      case 'Reading':
        return r.read;
      case 'Returning':
        return r.status.startsWith('Back') || r.related > 0;
      case 'Possible gaps':
        return r.issue;
      default:
        return true;
    }
  });
  function reset() {
    set('All visits');
    from('');
    search('');
    focusGroup('');
    focusText('');
    show(8);
  }
  function reveal() {
    document.getElementById('paths')?.scrollIntoView({ block: 'start' });
  }
  return (
    <div className={css.columns}>
      <section id="paths" className={css.feed}>
        <div className={css.heading}>
          <h1>Reader paths</h1>
          <a href="#trend" className={css.mobile}>
            Growth ↓
          </a>
          <Link href="/analytics/searches" prefetch={false}>
            Search log →
          </Link>
        </div>
        <p className={css.hint}>
          One anonymous visit at a time, newest first. Available from {since} through today.
        </p>
        <nav aria-label="Filter visits" className={css.filters}>
          {filters.map((f) => (
            <button
              type="button"
              key={f}
              aria-pressed={filter === f}
              onClick={() => {
                set(f);
                show(8);
              }}
            >
              {f}
            </button>
          ))}
        </nav>
        <div className={css.tools}>
          <input
            type="search"
            autoComplete="off"
            value={term}
            onChange={(e) => {
              search(e.target.value);
              show(8);
            }}
            aria-label="Find a question or text"
            placeholder="Find a question or text…"
          />
          <select
            value={source}
            aria-label="Filter by source"
            onChange={(e) => {
              from(e.target.value);
              show(8);
            }}
          >
            <option value="">All sources</option>
            {[...sources]
              .sort((a, b) => b[1] - a[1])
              .map(([name]) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
          </select>
        </div>
        <div className={css.match}>
          <span role="status">
            {filter === 'Search or read' ? 'With searches or reads · ' : ''}
            {matches.length} {matches.length === 1 ? 'visit' : 'visits'}
            {group ? ' from the same tab' : ''}
            {selected ? ' · ' + top.find((p) => p.path === selected)?.title : ''}
          </span>
          {(term || source || group || selected) && (
            <button
              type="button"
              onClick={() => {
                reset();
                set(filter === 'Search or read' ? 'All visits' : filter);
              }}
            >
              Clear filters
            </button>
          )}
        </div>
        {filter === 'Possible gaps' && (
          <p className={css.hint}>
            Zero results, a possibly incomplete Ask answer, or another search within five minutes without a
            recorded open. The results page itself may have been enough.
          </p>
        )}
        {filter === 'Returning' && (
          <p className={css.hint}>
            A returning browser or multiple visits in the same tab. Only visits sharing that tab can be linked.
          </p>
        )}
        {filter === 'Reading' && (
          <p className={css.hint}>Visits where at least one text reached 90 seconds and 50% scroll depth.</p>
        )}
        {matches.slice(0, limit).map((r) => (
          <Trail
            key={r.id}
            row={r}
            related={() => {
              reset();
              focusGroup(r.key);
              reveal();
            }}
          />
        ))}
        {!matches.length && (
          <p className={css.empty}>
            No matching visits.{' '}
            <button type="button" onClick={reset}>
              Show all visits
            </button>
          </p>
        )}
        {matches.length > limit && (
          <button type="button" className={css.load} onClick={() => show(limit + 12)}>
            Show more visits ↓
          </button>
        )}
        <details className={css.about}>
          <summary>How to read these paths</summary>
          <p>
            Input such as a tap or scroll identifies a visit. Thirty quiet minutes start a new visit. Known owner
            activity and likely crawlers are excluded. A person can make many visits.
          </p>
          <p>
            Steps are in time order. An open after a search may have come from another link. A read means the text
            reached halfway and 90 seconds. Older records used elapsed time until Dec 12, 2026. Time and depth are
            reported per text when available. A save records the action only.
          </p>
          <p>
            Only recent visits are retained. Longer-term totals use daily counts, with visits split at midnight
            UTC. Paths may omit unfinished typing or repeated opens. Use the timeline for the recorded events.
          </p>
        </details>
      </section>
      <aside id="trend">
        <a href="#paths" className={css.mobile}>
          ↑ Reader paths
        </a>
        <Trends trend={trend} />
        <section>
          <div className={css.heading}>
            <h2>What’s resonating</h2>
            <Link href="/analytics/reading" prefetch={false}>
              Reading →
            </Link>
          </div>
          <p className={css.hint}>Last seven complete days. Select a text to see its recent visits.</p>
          {top.map((p) => (
            <div key={p.path} className={css.book}>
              <button
                type="button"
                onClick={() => {
                  reset();
                  focusText(p.path);
                  reveal();
                }}
              >
                {p.title}
              </button>
              <small>
                {p.reads} reached halfway and 90s · {p.views} opens ·{' '}
                <Link prefetch={false} href={'/analytics' + p.path}>
                  History →
                </Link>
              </small>
            </div>
          ))}
          {!top.length && <p className={css.hint}>No texts reached halfway and 90 seconds this week.</p>}
        </section>
        {origins.size > 0 && (
          <section>
            <div className={css.heading}>
              <h2>Where visits started</h2>
              <Link prefetch={false} href="/analytics/sources">
                Sources →
              </Link>
            </div>
            <p className={css.hint}>
              Known sources of visits with a search or a read since {since}. Choose one to see the paths.
            </p>
            {[...origins]
              .sort((a, b) => b[1] - a[1])
              .slice(0, 6)
              .map(([name, n]) => (
                <button
                  className={css.origin}
                  key={name}
                  type="button"
                  onClick={() => {
                    reset();
                    set('Search or read');
                    from(name);
                    reveal();
                  }}
                >
                  <span>{name}</span>
                  <b>{n}</b>
                </button>
              ))}
          </section>
        )}
        {children}
        <div className={css.more}>
          <Link href="/analytics/answers" prefetch={false}>
            Ask answers →
          </Link>
          <Link href="/analytics/sources" prefetch={false}>
            Traffic sources →
          </Link>
        </div>
      </aside>
    </div>
  );
}
