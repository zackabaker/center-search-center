'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { sections, activeSection } from '@/lib/site-sections';

export default function MobileNav() {
  const pathname = usePathname();
  const current = activeSection(pathname);
  const [hiddenOn, setHiddenOn] = useState('');
  useEffect(() => {
    let last = window.scrollY;
    const scroll = () => {
      const y = Math.max(0, window.scrollY);
      if (Math.abs(y - last) < 12 && y > 64) return;
      setHiddenOn(y > 64 && y > last ? pathname : '');
      last = y;
    };
    window.addEventListener('scroll', scroll, { passive: true });
    return () => window.removeEventListener('scroll', scroll);
  }, [pathname]);

  return (
    <nav data-site-chrome aria-label="Primary" data-tucked={hiddenOn === pathname}
      className="fixed inset-x-0 bottom-0 z-40 md:hidden bg-[var(--background)] border-t border-[var(--hairline)] motion-safe:transition-transform data-[tucked=true]:translate-y-full focus-within:translate-y-0 print:hidden"
      style={{ paddingBottom: 'max(5px, env(safe-area-inset-bottom))' }}>
      <div className="flex">
        {sections.map(({ href, label, icon }) => (
          <Link key={href} href={href} aria-current={current === href ? 'page' : undefined}
            className="flex-1 flex flex-col justify-center items-center gap-1 min-h-[56px] text-[var(--ink-2)] aria-[current]:text-[var(--accent)] aria-[current]:font-semibold aria-[current]:shadow-[inset_0_2px_0_var(--accent)]">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={icon} /></svg>
            <span className="text-xs leading-tight whitespace-nowrap">{label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
