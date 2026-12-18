'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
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
          <Link href={'/post/' + entry.slug + (preview ? '?community=preview' : '')} className="group block py-3.5">
            <span className="block text-[13px] text-[var(--ink-2)]">
              <time dateTime={entry.day}>{formatDay.format(new Date(entry.day))}</time> · {entry.readers}+ readers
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
          <Link href={'/post/' + entry.slug + (preview ? '?community=preview' : '')}
            className={'group flex min-h-12 items-baseline justify-between gap-4 py-3.5 ' +
              (entries[i - 1]?.day === entry.day ? 'border-t border-[var(--hairline)]' : '')}>
            <span className="font-serif text-xl leading-snug group-hover:text-[var(--accent)] group-hover:underline">{entry.title}</span>
            <span className={quiet + ' shrink-0 tabular-nums'}>{entry.readers}+ readers</span>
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
  const [inlinePreview, setInlinePreview] = useState(false);
  const preview = compact ? inlinePreview : previewPage;
  const [feed, setFeed] = useState<Community>();
  const [failed, setFailed] = useState(false);
  const [limit, setLimit] = useState(8);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const refresh = () => {
      if (document.visibilityState === 'hidden') return;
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

  // Never substitute examples for real traffic, even while navigating back.
  const data = feed?.preview === preview ? feed : null;
  const empty = data && !data.readings.length && !data.highlights.length;
  const settings = <Link className={action} href="/my-study?tab=settings">Sharing preferences</Link>;
  return (
    <section aria-label="What others are reading" className="text-left">
      {compact && (
        <div className="mb-3">
          <h2 className="font-serif text-[1.625rem] font-medium leading-tight">What others are reading</h2>
          <p className="mt-1 text-[13px] text-[var(--ink-2)]">
            {preview ? 'Preview · Sample dates and counts' : 'From readers who share anonymously · Updated daily'}
          </p>
        </div>
      )}
      {preview && !compact && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 border-l-2 border-[var(--accent)] pl-4">
          <span className="text-sm font-medium">Preview · Real essays with sample dates and counts</span>
          <Link className={action} href="/community">Leave preview</Link>
        </div>
      )}
      {failed && !data ? (
        <p className={quiet} role="status">Reading activity is unavailable.{' '}
          <button type="button" className={action} onClick={() => setAttempt(i => i + 1)}>Try again</button>
        </p>
      ) : !data ? <p role="status" className={quiet + ' py-3'}>Loading reading activity…</p> : empty ? (
        <div className="border-t border-[var(--hairline)] pt-3">
          <p className={quiet + ' leading-relaxed'}>No shared activity yet. Essays and saved passages appear here when three or more readers choose the same one.</p>
          {!compact && <Link href="/community?preview=1" className={action}>Preview with examples →</Link>}
        </div>
      ) : (
        <>
          {data.readings.length > 0 &&
            <Timeline entries={data.readings.slice(0, compact ? 3 : undefined)} compact={compact} preview={preview} />}
          {!compact && data.highlights.length > 0 && (
            <section className="mt-12">
              <h2 className="mb-2 font-serif text-3xl font-medium">Popular highlights</h2>
              <p className={quiet + ' mb-6'}>Sentences saved by several readers. Open an essay to read the passage in context.</p>
              <Highlights entries={data.highlights.slice(0, limit)} preview={preview} />
              {data.highlights.length > limit &&
                <button type="button" onClick={() => setLimit(n => n + 8)} className={action}>More highlights ↓</button>}
            </section>
          )}
          {compact && !data.readings.length && <Highlights entries={data.highlights.slice(0, 1)} preview={preview} />}
        </>
      )}
      {compact && (
        <div className="flex flex-wrap gap-x-5">
          {(empty || preview) && <button type="button" aria-pressed={preview} className={action}
            onClick={() => { setFailed(false); setInlinePreview(!preview); }}>
            {preview ? 'Leave preview' : 'Preview with examples'}
          </button>}
          {empty ? settings : data && <Link className={action} href={preview ? '/community?preview=1' : '/community'}>View all →</Link>}
        </div>
      )}
      {!compact && (
        <div className="mt-10 border-t border-[var(--hairline)] pt-5">
          <h2 className="mb-2 font-serif text-xl font-medium">How this works</h2>
          <p className={quiet + ' leading-relaxed'}>
            Participation is optional. We group essay reads by day and saved sentences in four-week periods.
            Each group needs three different readers. We publish totals in ranges after at least 24 hours,
            without names or individual histories. The list refreshes daily.
          </p>
          {settings}
        </div>
      )}
    </section>
  );
}
