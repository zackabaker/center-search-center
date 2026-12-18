'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { fetchAccount, signInUrl, type AccountState } from '@/lib/account-client';

export default function AccountButton() {
  const [account, setAccount] = useState<AccountState>();
  useEffect(() => { void fetchAccount().then(setAccount); }, []);
  if (!account) return <span className="w-12" aria-hidden />;
  const {user, configured} = account;
  const text = 'inline-flex items-center min-h-11 px-1 text-sm text-[var(--accent)] hover:underline underline-offset-4 whitespace-nowrap';
  if (!user) return configured
    ? <a href={signInUrl('/my-study')} className={text}>Sign in</a>
    : <Link href="/my-study?tab=settings" className={text}>Account</Link>;
  return <>
    {user.owner && <Link href="/analytics" className={text} aria-label="Dashboard" title="Dashboard">
      <svg aria-hidden="true" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M3 3v18h18M8 17v-6m5 6V4m5 13V8" /></svg>
    </Link>}
    <Link href="/profile" aria-label="Your profile" title="Your profile" className={text}>
      <span className="max-w-20 truncate">{user.username ?? 'Profile'}</span>
    </Link>
  </>;
}
