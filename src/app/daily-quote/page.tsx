import type { Metadata } from 'next';
import DailyQuotePreview from './DailyQuotePreview';

export const metadata: Metadata = {
  title: 'Daily quote · Email preview',
  description: 'Preview a daily passage from Center Study and return to its place in the archive.',
  robots: { index: false, follow: false },
};

export default function DailyQuotePage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-8 pb-16 sm:px-8 sm:pt-12">
      <p className="text-[13px] uppercase tracking-[0.14em] text-[var(--accent)]">Email preview</p>
      <h1 className="mt-1 font-serif text-4xl sm:text-5xl">The daily quote</h1>
      <p className="mt-3 mb-6 text-[var(--ink-2)] leading-relaxed">
        One passage a day, linked to its place in the archive. This preview sends no email.
      </p>
      <DailyQuotePreview />
    </main>
  );
}
