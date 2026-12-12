'use client';
import Link from 'next/link';
import { useState } from 'react';
import type { series, pageReport } from './report';
import style from './dashboard.module.css';

type Totals = ReturnType<typeof series>;
const day = (s: string) =>
  new Date(s + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const signed = (v: number) => (v > 0 ? '+' + v : v.toString());
function Ink({ n, children }: { n: number; children: React.ReactNode }) {
  return <span className={n > 0 ? style.gain : n < 0 ? style.loss : style.muted}>{children}</span>;
}
export function Growth({ totals }: { totals: Totals }) {
  const [selected, set] = useState(0),
    [hover, inspect] = useState<number | null>(null);
  const s = totals[selected];
  const half = s.points.length / 2;
  const old = s.points.slice(0, half),
    recent = s.points.slice(half);
  const peak = Math.max(1, ...s.points.map((p) => p.n ?? 0));
  const i = hover ?? recent.length - 1;
  const at = recent[i],
    against = old[i];
  return (
    <section aria-label="Growth over time">
      <div className={style.tabs}>
        {totals.map((m, index) => (
          <button key={m.id} type="button" aria-pressed={index === selected} onClick={() => set(index)}>
            <span>{m.label}</span>
            <div>
              <strong>{m.total}</strong>
              {m.delta && <Ink n={(m.current ?? 0) - (m.prior ?? 0)}>{m.delta}</Ink>}
            </div>
            <small>
              {m.current === null
                ? 'Missing days'
                : m.prior === null
                  ? 'Prior period incomplete'
                  : `Previously ${m.baseline}`}
            </small>
          </button>
        ))}
      </div>
      <figure className={style.chart}>
        <figcaption>
          <span>
            <i />
            {day(at.day)} · <b>{at.n ?? '—'}</b>
          </span>
          <span>
            <i />
            {day(against.day)} · <b>{against.n ?? '—'}</b>
          </span>
          <span>{s.id === 'audience' ? 'Active tabs' : s.label} by day</span>
        </figcaption>
        <div className={style.bars} onMouseLeave={() => inspect(null)} onBlur={() => inspect(null)}>
          {recent.map((d, j) => (
            <button
              type="button"
              key={d.day}
              data-focus={j === hover}
              aria-label={`${day(d.day)} in the current period, ${d.n ?? 'no data'}. ${day(old[j].day)} in the previous period, ${old[j].n ?? 'no data'}.`}
              onFocus={() => inspect(j)}
              onPointerEnter={() => inspect(j)}
              onClick={() => inspect(j)}
            >
              {[old[j], d].map((pt) => (
                <span
                  key={pt.day}
                  data-absent={pt.n === null}
                  style={{ height: pt.n ? (100 * pt.n) / peak + '%' : '2px' }}
                />
              ))}
            </button>
          ))}
        </div>
        <div className={style.axis}>
          {recent.map((r, j) => (
            <span key={r.day}>
              {recent.length <= 7 || j === 0 || j === recent.length - 1 || j % 7 === 0 ? day(r.day) : ''}
            </span>
          ))}
        </div>
        {s.points.some((p) => p.n === null) && (
          <p className={style.muted}>
            A dash marks a day without comparable tracking. Incomplete totals are withheld.
          </p>
        )}
      </figure>
    </section>
  );
}
type Ranking = Pick<ReturnType<typeof pageReport>, 'mostRead' | 'mostViewed' | 'rising'>;
export function Pages({ ranking, comparable }: { ranking: Ranking; comparable: boolean }) {
  const [key, set] = useState<keyof Ranking>('mostRead');
  const reading = key === 'mostRead',
    rising = key === 'rising';
  const rows = ranking[key];
  const value = (p: Ranking['mostRead'][number]) => (reading ? p.reads : rising ? p.views - p.lastViews : p.views);
  return (
    <>
      <div className={style.switches}>
        {(
          [
            ['mostRead', 'Most read'],
            ['mostViewed', 'Most viewed'],
            ['rising', 'Gaining views'],
          ] as const
        ).map(([k, label]) =>
          k === 'rising' && !comparable ? null : (
            <button key={k} type="button" aria-pressed={k === key} onClick={() => set(k)}>
              {label}
            </button>
          ),
        )}
      </div>
      <div className={style.row + ' ' + style.headers}>
        <span>Page</span>
        <span>Views</span>
        <span>Reads</span>
        <span>{reading ? 'Δ reads' : 'Δ views'}</span>
      </div>
      {rows.map((p) => (
        <div className={style.row} key={p.path}>
          <div>
            <Link prefetch={false} href={p.path.startsWith('/post/') ? '/analytics' + p.path : p.path}>
              {p.title}
            </Link>
            <div className={style.line}>
              <span style={{ width: (100 * value(p)) / Math.max(1, value(rows[0])) + '%' }} />
            </div>
          </div>
          <span>{p.views}</span>
          <span>{p.path.startsWith('/post/') ? p.reads : '—'}</span>
          <span>
            {comparable ? (
              <Ink n={reading ? p.reads - p.lastReads : p.views - p.lastViews}>
                {signed(reading ? p.reads - p.lastReads : p.views - p.lastViews)}
              </Ink>
            ) : (
              '—'
            )}
          </span>
        </div>
      ))}
      {!rows.length && (
        <p className={style.empty}>
          {reading
            ? 'No sustained reads recorded. Try Most viewed.'
            : rising
              ? 'No pages gained views.'
              : 'No page activity recorded.'}
        </p>
      )}
      <p className={style.note}>
        Δ compares counts with the previous period. Select a text for its reading history.
      </p>
    </>
  );
}
