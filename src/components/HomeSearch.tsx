'use client';

import { useEffect, useState } from 'react';
import { readHistory, ANSWERS_CHANGED, readSavedAnswers } from '@/lib/answer-record';
import { useRouter } from 'next/navigation';
import { PinnedButton } from './PassageReader';
import SearchBox from './SearchBox';
import ContinueStudy from './ContinueStudy';
import AnswerStarters from './AnswerStarters';
import RollingLoader from '@/components/RollingLoader';

import { queryShape, searchHref } from '@/lib/query-shape';

export default function HomeSearch() {
  const [query, setQuery] = useState('');
  const [hasHistory, setHasHistory] = useState(false);
  useEffect(() => {
    const refresh = () => setHasHistory(readHistory().length > 0 || readSavedAnswers().length > 0);
    refresh();
    window.addEventListener(ANSWERS_CHANGED, refresh);
    window.addEventListener('pageshow', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(ANSWERS_CHANGED, refresh);
      window.removeEventListener('pageshow', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);
  // One box, no mode toggle (owner direction, 2026-11-16): the query's shape
  // picks the first view — a word or phrase gets exact matches, a sentence
  // gets similar passages, a question gets an answer. See lib/query-shape.
  const [isNavigating, setIsNavigating] = useState(false);
  const router = useRouter();

  const navigate = (q: string) => {
    setIsNavigating(true);
    router.push(searchHref(q));
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <SearchBox home query={query} change={setQuery} submit={navigate} busy={isNavigating} />
      <PinnedButton />
      {!query && !isNavigating && <div className="md:hidden"><ContinueStudy /></div>}
      <div className="mt-4 relative">
        <div className={isNavigating ? 'opacity-0 pointer-events-none' : undefined} aria-hidden={isNavigating || undefined}>
          <AnswerStarters busy={isNavigating} history={hasHistory} />
        </div>
        {isNavigating && (
          <div className="absolute inset-x-0 top-2">
            <RollingLoader label={queryShape(query) === 'question' ? 'Preparing your answer…' : query.trim() ? <>Searching for &ldquo;{query.trim()}&rdquo;&hellip;</> : <>Opening search&hellip;</>} />
          </div>
        )}
      </div>
    </div>
  );
}
