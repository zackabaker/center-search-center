'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { dailyIssueLabel, localDateKey, shiftDate } from '@/lib/daily-quote';
import { dailyQuoteEmail } from '@/lib/daily-quote-email';

const minDate = '1900-01-01';
const maxDate = '2100-12-31';

function watchDate(update: () => void) {
  let timer: number;
  function schedule() {
    window.clearTimeout(timer);
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    timer = window.setTimeout(schedule, midnight.getTime() - now.getTime() + 100);
    update();
  }
  schedule();
  document.addEventListener('visibilitychange', schedule);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener('visibilitychange', schedule);
  };
}

function EmailFrame({ date, phone }: { date: string, phone: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    // The document contains no scripts. Measure the email's table as its
    // width changes, keeping the page itself as the only scroll surface.
    let observer: ResizeObserver | undefined;
    const measure = () => {
      observer?.disconnect();
      const table = el.contentDocument?.querySelector('table');
      if (!table) return;
      const resize = () => { el.style.height = Math.ceil(table.getBoundingClientRect().height) + 1 + 'px'; };
      observer = new ResizeObserver(resize);
      observer.observe(table);
      resize();
    };
    measure();
    el.addEventListener('load', measure);
    return () => { observer?.disconnect(); el.removeEventListener('load', measure); };
  }, [date]);

  const { html, subject } = dailyQuoteEmail(date, true);
  return (
    <div className={`mx-auto w-full border border-[var(--hairline)] ${phone ? 'max-w-[390px]' : 'max-w-[602px]'}`}>
      <iframe
        ref={frame}
        title={subject}
        sandbox="allow-same-origin allow-top-navigation-by-user-activation"
        className="block w-full border-none"
        height="480"
        srcDoc={html}
      />
    </div>
  );
}

const control = 'inline-flex items-center justify-center min-h-11 min-w-11 px-2 text-sm hover:text-[var(--accent)] hover:underline disabled:opacity-40 disabled:no-underline';

export default function DailyQuotePreview() {
  const today = useSyncExternalStore(watchDate, localDateKey, () => '');
  const [selected, setSelected] = useState('');
  const [phone, setPhone] = useState(false);
  const date = selected || today;

  if (!date) return <p role="status" className="min-h-96 py-12 text-center text-[var(--ink-2)]">Opening today’s passage…</p>;

  const download = 'data:text/html;charset=utf-8,' + encodeURIComponent(dailyQuoteEmail(date).html);
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-2 border-y border-[var(--hairline)] py-1">
        <div role="group" aria-label="Issue date" className="flex min-w-0 max-w-full items-center">
          <button type="button" className={control + ' text-xl'} aria-label="Previous day" disabled={date <= minDate}
            onClick={() => setSelected(shiftDate(date, -1))}>←</button>
          <input
            type="date" value={date} aria-label="Choose a date" min={minDate} max={maxDate}
            className="min-h-11 min-w-0 w-[9.75rem] bg-transparent text-center text-base dark:[color-scheme:dark]"
            onChange={e => { if (e.target.validity.valid && e.target.value) setSelected(e.target.value); }}
          />
          <button type="button" className={control + ' text-xl'} aria-label="Next day" disabled={date >= maxDate}
            onClick={() => setSelected(shiftDate(date, 1))}>→</button>
          <button type="button" className={control} disabled={!selected} onClick={() => setSelected('')}>Today</button>
        </div>
        <div role="group" aria-label="Preview width" className="hidden sm:flex">
          {(['Desktop', 'Phone'] as const).map(view => (
            <button type="button" key={view} className={control + ' aria-pressed:font-semibold aria-pressed:text-[var(--accent)] aria-pressed:underline underline-offset-4'}
              aria-pressed={phone === (view === 'Phone')} onClick={() => setPhone(view === 'Phone')}>{view}</button>
          ))}
        </div>
      </div>
      <p className="sr-only" role="status">{dailyIssueLabel(date)}</p>
      <EmailFrame date={date} phone={phone} />
      <div className="mt-4 flex justify-center">
        <a className={control + ' text-[var(--accent)] underline underline-offset-4'} href={download} download={`center-study-${date}.html`}>
          Download email HTML <span className="ml-2" aria-hidden="true">↓</span>
        </a>
      </div>
    </>
  );
}
