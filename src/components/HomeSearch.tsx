'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PinnedButton } from './PassageReader';
import SearchBox from './SearchBox';
import SceneMark from '@/components/SceneMark';
import RollingLoader from '@/components/RollingLoader';
import Link from 'next/link';
import { searchHref } from '@/lib/query-shape';
import starters from '../../tutor/starters.json';

// Under the box: questions worth asking, each opening the tutor's saved
// answer (owner direction, 2026-11-19: these replace the single-word search
// suggestions). The list is the tutor's own starter list.
const QUESTIONS = starters as { id: string; q: string }[];

export default function HomeSearch() {
  const [query, setQuery] = useState('');
  // One box, no mode toggle (owner direction, 2026-11-16): the query's shape
  // picks the first view — a word or phrase gets exact matches, a sentence
  // gets similar passages, a question gets an answer. See lib/query-shape.
  const [isNavigating, setIsNavigating] = useState(false);
  const router = useRouter();

  // icon speeds up as the user engages: idle → typing → launched.
  // Typing must be UNMISTAKABLY alive (8× ≈ 2.25s/rotation) — at 3× the
  // reaction was too subtle to register as a response to input.
  const iconSpeed = isNavigating ? 12 : query.length > 0 ? 8 : 1;

  const navigate = (q: string) => {
    setIsNavigating(true);
    const go = () => router.push(searchHref(q));
    setTimeout(() => {
      // The transition is decoration; the navigation must not depend on it.
      // A hidden tab aborts the transition (and delays its callback), so go
      // straight there in that case, and swallow the aborted-transition
      // rejections that otherwise surface as unhandled errors.
      if (
        typeof document !== 'undefined' &&
        'startViewTransition' in document &&
        document.visibilityState === 'visible'
      ) {
        const vt = (document as Document & {
          startViewTransition: (cb: () => void) => { ready?: Promise<unknown>; finished?: Promise<unknown> };
        }).startViewTransition(go);
        vt?.ready?.catch(() => {});
        vt?.finished?.catch(() => {});
      } else {
        go();
      }
    }, 160);
  };

  return (
    <>
      {/* Icon — desktop only; on mobile it pushed the search bar below the
          fold, so it's hidden there to keep search visible */}
      <div
        className="mx-auto mb-6 hidden sm:flex justify-center"
        style={{ viewTransitionName: 'center-icon' } as React.CSSProperties}
      >
        <SceneMark size={80} spin speed={iconSpeed} className="text-gray-400 dark:text-gray-500" />
      </div>
      {/* Small top margin on mobile so the search sits comfortably below the CTA */}
      <div className="h-2 sm:hidden" />

      <div className="w-full max-w-2xl mx-auto">
        <SearchBox home query={query} change={setQuery} submit={navigate} busy={isNavigating} />
        <PinnedButton />

        {/* Starter questions. Once a search is launched they give way to the
            rolling loader (owner direction, 2026-11-17): suggestions under a
            search that is already running read as noise. The chips keep
            their space (transparent, not `invisible`: a global rule keeps
            buttons visible) so nothing below jumps. */}
        <div className="mt-4 relative">
          <div className={isNavigating ? 'opacity-0 pointer-events-none' : undefined} aria-hidden={isNavigating || undefined}>
            <p className="text-xs text-gray-400 dark:text-gray-500 text-center mb-2">Or start with a question</p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {QUESTIONS.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/oracle/a/${s.id}`}
                    tabIndex={isNavigating ? -1 : undefined}
                    className="block h-full rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:border-gray-400 dark:hover:border-gray-500 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all"
                  >
                    {s.q}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          {isNavigating && (
            <div className="absolute inset-x-0 top-2">
              <RollingLoader label={query.trim() ? <>Searching for &ldquo;{query.trim()}&rdquo;&hellip;</> : <>Opening search&hellip;</>} />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
