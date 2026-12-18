'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import DarkModeToggle from '@/components/DarkModeToggle';
import SceneMark from '@/components/SceneMark';
import AccountButton from '@/components/AccountButton';
import { activeSection, sections } from '@/lib/site-sections';

export default function SiteNav() {
  const current = activeSection(usePathname());
  return (
    <header data-site-chrome className="sticky top-0 z-30 bg-[var(--background)] border-b border-[var(--hairline)] print:hidden">
      <div className="mx-auto max-w-[1120px] px-4 md:px-7 h-12 flex items-center justify-between gap-3">
        <Link href="/" aria-label="Center Study Center home" className="scene-hover font-serif text-[18px] lg:text-xl font-semibold tracking-tight flex items-center gap-2 whitespace-nowrap">
          <SceneMark size={21} className="text-[var(--accent)]" />
          Center Study Center
        </Link>
        <nav aria-label="Primary" className="hidden md:flex gap-4 lg:gap-8 h-full">
          {sections.map(({href, label}) =>
            <Link key={href} href={href} aria-current={current === href ? 'page' : undefined} className="flex items-center text-sm text-[var(--ink-2)] hover:text-[var(--accent)] aria-[current]:text-[var(--accent)] aria-[current]:shadow-[inset_0_-2px_0_var(--accent)] aria-[current]:font-semibold">
              {label}
            </Link>)}
        </nav>
        <div className="flex items-center gap-1 lg:gap-3">
          <DarkModeToggle />
          <AccountButton />
        </div>
      </div>
    </header>
  );
}
