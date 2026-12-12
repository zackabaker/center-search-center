import type { Thread } from '@/lib/threads';
export function Timeline({ thread, base = '' }: { thread: Thread; base?: string }) {
  const dates = [...thread.counts.keys()].map(Number).filter(Number.isFinite);
  if (!dates.length) return null;
  const start = Math.min(...dates),
    end = Math.max(...dates);
  const max = Math.max(...dates.map((y) => thread.counts.get(String(y))!));
  const years = Array.from({ length: end - start + 1 }, (_, i) => start + i);
  return (
    <figure className="my-5">
      <figcaption className="flex justify-between gap-2 text-sm mb-2 text-[var(--ink-2)]">
        <span>
          {thread.n} texts · {start}–{end}
        </span>
        <span>Choose a year ↓</span>
      </figcaption>
      <div>
        <div
          className="grid gap-x-1 gap-y-3 sm:flex"
          style={{
            gridTemplateColumns: `repeat(${Math.ceil(years.length / Math.ceil(years.length / 11))},minmax(0,1fr))`,
          }}
        >
          {years.map((y) => {
            const n = thread.counts.get(String(y)) ?? 0;
            const cell = (
              <>
                <span className="text-[13px]">{n || '·'}</span>
                <span
                  style={{ height: Math.max(1, (n / max) * 58) }}
                  className="block mx-auto w-3/5 bg-[var(--accent)] group-hover:opacity-60"
                />
                <span className="border-t pt-1 border-[var(--hairline)] text-[13px]">{String(y).slice(2)}</span>
              </>
            );
            const cls = 'group flex flex-col justify-end flex-1 text-center tabular-nums';
            return n ? (
              <a key={y} href={`${base}#y${y}`} className={cls} aria-label={`${y}, ${n} texts`}>
                {cell}
              </a>
            ) : (
              <span key={y} className={cls}>
                {cell}
              </span>
            );
          })}
        </div>
      </div>
      <p className="mt-2 text-sm text-[var(--ink-2)]">
        Distinct texts with mapped passages by year.{' '}
        {thread.counts.get('Undated') ? `${thread.counts.get('Undated')} undated.` : ''}
      </p>
    </figure>
  );
}
