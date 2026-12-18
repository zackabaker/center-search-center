'use client';

import { useEffect, useRef, useState } from 'react';
import { SearchHit } from '@/components/PassageReader';
import { passageHref } from '@/lib/idioms';
import { RESULT_LIST, RESULT_META, RESULT_TAG } from '@/components/SearchResultRow';
import { embedQueryClient, modelLoaded } from '@/lib/embed-client';

interface Res { anchor: string | null; slug: string; title: string; source: string; text: string; score: number; }

const SOURCE_LABELS: Record<string, string> = {
  substack: 'Substack', gablog: 'GABlog', book: 'Anthropomorphics', pdf: 'Essay',
  reddit: 'Reddit', twitter: 'X', chronicle: 'Chronicle · Gans', ap: 'Anthropoetics · ref',
};

type Status = 'idle' | 'loading-model' | 'searching' | 'done' | 'error';

export default function SemanticResults({
  query,
  sources,
  noClientFallback = false,
  onCount,
}: {
  query: string;
  sources: string[];
  /** When set, a server-embedding outage fails quietly instead of triggering
      the ~30 MB in-browser model download — used by auto-run contexts (the
      zero-result rescue) where the reader never asked for semantic search. */
  noClientFallback?: boolean;
  onCount?: (query: string, count: number) => void;
}) {
  const [results, setResults] = useState<Res[] | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [progress, setProgress] = useState(0);
  // Cache the last query's embedding so flipping a source toggle re-runs the
  // (cheap) cosine search without re-embedding the query in the browser.
  const vecCache = useRef<{ q: string; vec: number[] } | null>(null);

  const q = query.trim();
  const enabled = q.replace(/\s/g, '').length >= 2;
  useEffect(() => {
    if (!enabled) return;
    const ctl = new AbortController();
    async function search() {
      try {
        // Server-first: /api/semantic embeds raw text server-side — no 30 MB
        // model download. The client-side model is kept only as a fallback
        // (e.g. embed function cold-failure), or reused if already loaded.
        setStatus('searching');
        let r = await fetch('/api/semantic', {
          signal: ctl.signal,
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            vecCache.current && vecCache.current.q === q
              ? { q, expand: true, vector: vecCache.current.vec, sources }
              : modelLoaded()
              ? { q, expand: true, vector: (vecCache.current = { q, vec: await embedQueryClient(q, () => {}) }).vec, sources }
              : { q, expand: true, sources }
          ),
        });
        if (ctl.signal.aborted) return;

        if (r.status === 503 && noClientFallback) {
          setStatus('error');
          return;
        }
        if (r.status === 503) {
          // Server embedding unavailable — fall back to embedding in-browser.
          setStatus(modelLoaded() ? 'searching' : 'loading-model');
          const vec = await embedQueryClient(q, (p) => { if (!ctl.signal.aborted) setProgress(p); });
          if (ctl.signal.aborted) return;
          vecCache.current = { q, vec };
          setStatus('searching');
          r = await fetch('/api/semantic', {
            signal: ctl.signal,
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ q, expand: true, vector: vec, sources }),
          });
          if (ctl.signal.aborted) return;
        }

        if (!r.ok) throw new Error('unavailable');
        const data = await r.json();
        if (ctl.signal.aborted) return;
        setResults(data.results || []);
        onCount?.(q, data.results?.length ?? 0);
        setStatus('done');
      } catch {
        if (!ctl.signal.aborted) setStatus('error');
      }
    }
    // Skip an abandoned render before starting a potentially expensive embed.
    const timer = setTimeout(search, 0);
    return () => { clearTimeout(timer); ctl.abort(); };
  }, [q, enabled, sources, noClientFallback, onCount]);

  if (!enabled || status === 'idle') return null;

  if (status === 'loading-model') {
    return (
      <div className="py-12 text-center">
        <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">Loading the semantic model…</p>
        <p className="text-xs text-gray-400 dark:text-gray-500 mb-4">~30&nbsp;MB, downloaded once and cached in your browser</p>
        <div className="max-w-xs mx-auto h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
          <div className="h-full bg-blue-500 transition-all" style={{ width: `${Math.round(progress)}%` }} />
        </div>
      </div>
    );
  }
  if (status === 'searching') {
    return <p className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">Searching by meaning…</p>;
  }
  if (status === 'error') {
    return (
      <div className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">
        <p>Meaning search isn&rsquo;t available right now.</p>
        <p className="mt-1 text-xs">Try Text search or AI answer.</p>
      </div>
    );
  }
  if (!results || results.length === 0) {
    return <p className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">No passages found.</p>;
  }

  return (
    <div>
      <p className="text-xs text-gray-400 dark:text-gray-500 mb-4">
        {results.length} {results.length === 1 ? 'passage' : 'passages'} · closest matches first
      </p>
      <div className={RESULT_LIST}>
        {results.map((r, i) => (
          <SearchHit key={r.slug + '-' + i} {...r} query={query} href={passageHref(r.slug, r.anchor, r.text)}>
            <div className={RESULT_META}>
              <span className={RESULT_TAG}>{SOURCE_LABELS[r.source] || r.source}</span>
            </div>
          </SearchHit>
        ))}
      </div>
    </div>
  );
}
