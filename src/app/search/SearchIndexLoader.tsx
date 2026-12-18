'use client';

import { useEffect, useRef, useState } from 'react';
import { hydrateWireEntries, type SearchEntry } from '@/lib/search-index';
import SearchPageClient from './SearchPageClient';
import TopLoadingBar from '@/components/TopLoadingBar';
import RollingLoader from '@/components/RollingLoader';
import SearchBox from '@/components/SearchBox';
import { useRouter, useSearchParams } from 'next/navigation';
import { searchHref, queryShape } from '@/lib/query-shape';
import { SearchHit } from '@/components/PassageReader';
import { RESULT_LIST, RESULT_META, RESULT_TAG } from '@/components/SearchResultRow';

type QuickHit = { slug: string; title: string; source: string; date: string | null; snippet: string };
const QUICK_LABELS: Record<string, string> = {
  substack: 'Substack essay', gablog: 'GABlog post', book: 'Anthropomorphics', pdf: 'Essay', lecture: 'Lecture',
};

// The first results for a ?q= arriving by link, from the server, so a phone
// shows them at once while the full index downloads.
function useQuickResults(q: string) {
  const [quick, setQuick] = useState<{ q: string; total: number; results: QuickHit[] } | null>(null);
  useEffect(() => {
    if (q.trim().length < 2) return;
    let cancelled = false;
    const t = setTimeout(() => {
      fetch(`/api/search-quick?q=${encodeURIComponent(q.trim())}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (!cancelled && d) setQuick(d); })
        .catch(() => {});
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [q]);
  return quick && quick.q === q.trim() ? quick : null;
}

// Fetches the search index as cached JSON instead of shipping it inside the
// page HTML. The page paints instantly; the index streams in behind a brief
// loading state and is browser/CDN-cached for subsequent visits.

export default function SearchIndexLoader() {
  const shell = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<{ entries: SearchEntry[]; totalPosts: number; resume: boolean } | null>(null);
  const [error, setError] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const router = useRouter();
  const params = useSearchParams();
  const pendingQ = draft ?? params.get('q') ?? '';
  const view = draft === null ? params.get('view') ?? (params.get('mode') === 'meaning' ? 'similar' : null) : null;
  const picked = view === 'similar' || view === 'exact' ? view : null;
  const quick = useQuickResults(!data && (picked === 'exact' || (!picked && queryShape(pendingQ) === 'words')) ? pendingQ : '');

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/search-index?v=${process.env.NEXT_PUBLIC_INDEX_V}`)
      .then((r) => {
        if (!r.ok) throw new Error('index fetch failed');
        return r.json();
      })
      .then((d) => {
        if (cancelled) return;
        // The wire format ships only what the client can't derive; rebuild
        // full entries (contentWords, titleWords, excerpt) here, off the
        // interaction path, before the search UI mounts.
        const resume = !!shell.current?.contains(document.activeElement) && document.activeElement instanceof HTMLInputElement;
        setData({ entries: hydrateWireEntries(d.entries), totalPosts: d.totalPosts, resume });
      })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, []);

  if (error) {
    return (
      <main className="max-w-4xl w-full mx-auto px-4 py-16 text-center">
        <p className="text-gray-500 dark:text-gray-400 mb-3">Search index failed to load.</p>
        <button
          onClick={() => window.location.reload()}
          className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
        >
          Try again
        </button>
      </main>
    );
  }

  if (!data) {
    // Functional shell while the index streams in: the input is live and
    // ALWAYS shows the pending query — including one arriving via a shared
    // ?q= link — so the page never looks like it lost the user's search.
    return (
      <>
        <TopLoadingBar label="Loading search" />
        <main className="max-w-4xl w-full mx-auto px-4 pt-6 pb-24 sm:py-10">
          {/* Same header and box as the loaded search page (SearchPageClient),
              element for element, so nothing moves when the index arrives. */}
          <div ref={shell} className="-mx-4 px-4 pt-3 pb-3 bg-[var(--background)] border-b border-gray-200 dark:border-gray-800">
            <SearchBox query={pendingQ} change={setDraft} picked={picked}
              submit={q => {
                if (!picked && queryShape(q) === 'question') router.push(searchHref(q));
              }} />
          </div>
          {/* No suggestion chips here (owner direction, 2026-11-17): a search
              is already under way, so the only thing to show is that it is
              running. */}
          {quick && quick.results.length > 0 ? (
            <section className="mt-6" aria-label="First results">
              <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
                {quick.total.toLocaleString('en-US')}{quick.total === 1 ? ' text' : ' texts'}{' · loading the rest of search…'}
              </p>
              <div className={RESULT_LIST}>
                {quick.results.map((r) => (
                  <SearchHit key={r.slug} {...r} text={r.snippet} query={quick.q} href={`/post/${r.slug}?q=${encodeURIComponent(quick.q)}`}>
                    <div className={RESULT_META}>
                      <span className={RESULT_TAG}>{QUICK_LABELS[r.source] ?? r.source}</span>
                      {r.date && <span className="text-xs text-gray-400">{r.date}</span>}
                    </div>
                  </SearchHit>
                ))}
              </div>
            </section>
          ) : (
            <RollingLoader
              className="mt-10"
              label={pendingQ
                ? <>Searching for &ldquo;{pendingQ}&rdquo;&hellip;</>
                : <>Loading the archive&hellip;</>}
            />
          )}
        </main>
      </>
    );
  }

  // Keep typing across the handoff even if the router is restoring a previous URL.
  return <SearchPageClient {...data} initialQ={pendingQ} initialView={picked} />;
}
