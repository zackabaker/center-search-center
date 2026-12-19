'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useReadingHistory } from '@/hooks/useReadingHistory';
import { latestKey } from '@/lib/commonplace';
import { loadCommunity } from '@/lib/community-client';
import type { Community, Highlighted, Reading } from '@/lib/community';

const quiet = 'text-sm text-[var(--ink-2)]';
const action = 'inline-flex min-h-11 items-center text-sm font-medium text-[var(--accent)] underline decoration-1 underline-offset-4';
const formatDay = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' });

function Timeline({ entries, compact, preview }: { entries: Reading[]; compact: boolean; preview: boolean }) {
  if (compact) return (
    <ol className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
      {entries.map(entry => (
        <li key={entry.slug}>
          <Link prefetch={false} href={'/post/' + entry.slug + (preview ? '?community=preview' : '')} className="group block py-3.5">
            <span className="block text-[13px] text-[var(--ink-2)]">
              <time dateTime={entry.day}>{formatDay.format(new Date(entry.day))}</time>{entry.readers ? " · "+entry.readers+"+ readers" : null}
            </span>
            <span className="mt-0.5 block font-serif text-[1.1875rem] font-medium leading-tight group-hover:text-[var(--accent)]">
              {entry.title}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
  return (
    <ol className="border-b border-[var(--hairline)]">
      {entries.map((entry, i) => (
        <li key={entry.slug}>
          {entries[i - 1]?.day !== entry.day &&
            <time dateTime={entry.day} className="block border-t border-current pt-5 pb-1 text-sm font-medium uppercase tracking-wider">
              {formatDay.format(new Date(entry.day))}
            </time>}
          <Link prefetch={false} href={'/post/' + entry.slug + (preview ? '?community=preview' : '')}
            className={'group flex min-h-12 items-baseline justify-between gap-4 py-3.5 ' +
              (entries[i - 1]?.day === entry.day ? 'border-t border-[var(--hairline)]' : '')}>
            <span className="font-serif text-xl leading-snug group-hover:text-[var(--accent)] group-hover:underline">{entry.title}</span>
            {entry.readers && <span className={quiet + ' shrink-0 tabular-nums'}>{entry.readers}+ readers</span>}
          </Link>
        </li>
      ))}
    </ol>
  );
}

function Highlights({ entries, preview }: { entries: Highlighted[]; preview: boolean }) {
  return (
    <ul className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
      {entries.map(h => (
        <li key={h.slug + h.anchor + h.text} className="py-6">
          <blockquote className="border-l-2 border-[var(--accent)] pl-4 font-serif text-[1.3rem] leading-relaxed">“{h.text}”</blockquote>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 pl-[18px]">
            <Link className={action} href={'/post/' + h.slug + (preview ? '?community=preview' : '') + '#' + h.anchor}>{h.title} →</Link>
            <span className={quiet}>{h.readers}+ readers</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function CommunityFeed({ compact = false, preview: previewPage = false }: { compact?: boolean; preview?: boolean }) {
  const preview = previewPage;
  const { history } = useReadingHistory();
  const [showLocal, setShowLocal] = useState(false);
  const [feed, setFeed] = useState<Community>();
  const [failed, setFailed] = useState(false);
  const [limit, setLimit] = useState(8);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const refresh = () => {
      if (document.visibilityState === 'hidden') return;
      try {
        setShowLocal((preview || process.env.NODE_ENV === 'development') && localStorage.getItem(latestKey) !== '1');
      } catch { setShowLocal(false); }
      void loadCommunity(preview).then(result => {
        if (!cancelled) { setFailed(false); setFeed(result); }
      }).catch(() => { if (!cancelled) setFailed(true); });
    };
    refresh();
    const interval = window.setInterval(refresh, 30 * 60 * 1000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [attempt, preview]);

  // Local examples never leave this tab or contribute to public counts.
  const data = feed?.preview === preview ? feed : null;
  const local = showLocal && data && !data.readings.length ? history
    .filter(h => h && /^[a-z0-9-]+$/.test(h.slug) && typeof h.title === 'string' && Number.isFinite(Date.parse(h.viewedAt)))
    .map(h => ({ slug: h.slug, title: h.title, day: new Date(h.viewedAt).toISOString().slice(0,10) })) : [];
  const readings = local.length ? local : data?.readings ?? [];
  const settings = <Link className={action} href="/my-study?tab=settings">Sharing preferences</Link>;
  if (compact && !readings.length && !data?.highlights.length) return null;
  return (
    <section aria-label="What others are reading" className="text-left">
      {compact && <h2 className="font-serif text-[1.625rem] font-medium leading-tight mb-3">What others are reading</h2>}
      {local.length > 0 && <p className={quiet + ' mb-3'}>Private preview · Recent essays from this browser</p>}
      {failed && !data ? (
        <p className={quiet} role="status">Reading activity is unavailable.{' '}
          <button type="button" className={action} onClick={() => setAttempt(i => i + 1)}>Try again</button>
        </p>
      ) : !data ? <p role="status" className={quiet + ' py-3'}>Loading reading activity…</p> : (
        <>
          {readings.length > 0 ?
            <Timeline entries={readings.slice(0, compact ? 3 : undefined)} compact={compact} preview={preview} /> :
            !compact && <p className={quiet}>{preview ? 'Open an essay to see it here.' : 'No recent essays to show yet.'}</p>}
          {!compact && data.highlights.length > 0 && (
            <section className="mt-12">
              <h2 className="mb-2 font-serif text-3xl font-medium">Popular highlights</h2>
              <p className={quiet + ' mb-6'}>{preview ? 'Preview · Sample highlight counts on real passages.' : 'Sentences saved by several readers. Open an essay to read the passage in context.'}</p>
              <Highlights entries={data.highlights.slice(0, limit)} preview={preview} />
              {data.highlights.length > limit &&
                <button type="button" onClick={() => setLimit(n => n + 8)} className={action}>More highlights ↓</button>}
            </section>
          )}
          {compact && !readings.length && <Highlights entries={data.highlights.slice(0, 1)} preview={preview} />}
        </>
      )}
      {compact ? <Link className={action} href="/community">View all →</Link> : (
        <div className="mt-10 border-t border-[var(--hairline)] pt-5">
          {preview ? <Link className={action} href="/community">Leave preview</Link> : <>
            {!data?.highlights.length && <Link href="/community?preview=1" className={action}>Preview popular highlights →</Link>}
            <h2 className="mb-2 font-serif text-xl font-medium">How this works</h2>
            <p className={quiet + ' leading-relaxed'}>
              Recent titles come from daily archive totals, with at least three reads over the past week.
              Reader counts and highlights come from people who opt in. They appear in groups of at least three after a day or more.
              Names, notes and individual histories stay private.
            </p>
            {settings}
          </>}
        </div>
      )}
    </section>
  );
}
