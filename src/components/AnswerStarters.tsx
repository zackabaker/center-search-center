import Link from 'next/link';
import starters from '../../tutor/starters.json';

// These permalinks open the complete prepared answer in the same reader as
// search. They are useful even when new generation is temporarily offline.
export default function AnswerStarters({ busy = false, history = false, compact = false }: { busy?: boolean; history?: boolean; compact?: boolean }) {
  if (compact) return (
    <div className="flex flex-wrap items-baseline justify-center gap-x-6 text-[13px] sm:text-sm text-[var(--ink-2)]">
      <details className="group open:w-full">
        <summary tabIndex={busy ? -1 : undefined} className="inline-flex cursor-pointer items-center gap-1.5 py-3 hover:text-[var(--accent)]">
          Suggested questions <span aria-hidden="true" className="group-open:rotate-180">⌄</span>
        </summary>
        <AnswerStarters busy={busy} />
      </details>
      {history && <Link tabIndex={busy ? -1 : undefined} className="inline-block py-3 hover:underline" href="/my-study?tab=questions">Past questions</Link>}
    </div>
  );
  return (
    <section aria-label="Suggested questions" className="text-left">
      <div className="flex flex-wrap items-center justify-between gap-x-2 text-[13px] text-[var(--ink-2)] min-h-11">
        <span className="tracking-widest uppercase">Start with a question</span>
        {history && <Link tabIndex={busy ? -1 : undefined} href="/my-study?tab=questions" className="inline-flex min-h-11 items-center font-medium text-[var(--accent)] hover:underline">Past questions →</Link>}
      </div>
      <ul className="border-t border-[var(--hairline)]">
        {starters.map(s => (
          <li key={s.id} className="border-b border-[var(--hairline)]">
            <Link
              href={'/oracle/a/' + s.id}
              data-search-action="ux:suggest-question"
              prefetch={false}
              tabIndex={busy ? -1 : undefined}
              className="group flex items-center justify-between min-h-12 py-3 gap-4 font-serif text-[1.08rem] sm:text-[1.17rem] leading-snug hover:text-[var(--accent)]"
            >
              {s.q}
              <span aria-hidden className="shrink-0 text-[var(--accent)] motion-safe:transition-transform group-hover:translate-x-1">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
