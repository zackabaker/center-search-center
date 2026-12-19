'use client';

import { useEffect, useState } from 'react';
import { fetchAccount, signInUrl, type AccountState } from '@/lib/account-client';

const dismissed = 'csc-hide-account-invitation';
const benefit = 'Pick up where you left off on another device. Sign in to sync saved passages, notes, saved answers and reading positions.';

export function AccountInvitation({ account, home = false, next }: {
  account: AccountState;
  home?: boolean;
  next: string;
}) {
  const [hidden, setHidden] = useState(false);
  if (account.user || hidden || !account.configured) return null;

  const join = <>
    <a className="inline-flex min-h-11 items-center bg-[var(--accent)] text-[var(--background)] px-4 text-sm font-medium hover:underline underline-offset-4"
      href={signInUrl(next)} data-search-action={home ? 'ux:join-home' : 'ux:join-study'}>
      Continue with Google →
    </a>
    <p className="mt-3 max-w-[65ch] text-[13px] leading-relaxed text-[var(--ink-2)]">
      You choose whether to import passages saved while signed out. Your account records reading and search history. Center Study keeps your email to contact you.
    </p>
  </>;
  if (!home) return (
    <section className="mb-7 border-b border-[var(--hairline)] pb-5" aria-label="Free account">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl tracking-tight">Create a free account</h2>
          <p className="edition-muted mt-1 max-w-[50ch]">{benefit}</p>
        </div>
        {join}
      </div>
    </section>
  );
  return (
    <div className="relative border-t border-[var(--hairline)] pt-3 pr-10 text-sm leading-relaxed">
      <p className="text-[var(--ink-2)]">{benefit}</p>
      <details className="group">
        <summary className="edition-link inline-flex min-h-11 items-center cursor-pointer gap-1.5">
          Create a free account <span aria-hidden="true" className="group-open:rotate-180">⌄</span>
        </summary>
        <div className="mt-1">{join}</div>
      </details>
      <button type="button" aria-label="Dismiss account invitation"
        className="absolute top-0 -right-2 grid size-11 place-items-center text-lg text-[var(--ink-2)] hover:text-[var(--accent)]"
        onClick={() => {
          setHidden(true);
          try { localStorage.setItem(dismissed, '1'); } catch { /* Still dismiss for this view. */ }
        }}>×</button>
    </div>
  );
}

// Mounted only when the reader has something to return to.
export default function ReturningReaderInvitation() {
  const [account, setAccount] = useState<AccountState>();
  useEffect(() => {
    try { if (localStorage.getItem(dismissed) === '1') return; } catch { return; }
    void fetchAccount().then(setAccount);
  }, []);
  return account ? <AccountInvitation account={account} home next="/my-study?tab=passages" /> : null;
}
