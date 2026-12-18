'use client';

import { logAccountEvent } from '@/lib/account-client';
import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { RESULT_LIST, RESULT_TAG } from '@/components/SearchResultRow';
import { ContentSource } from '@/lib/types';
import { logSearch } from '@/lib/log-search';
import { logStay } from '@/lib/log-stay';
import {
  SearchEntry,
  SearchResult,
  WordIndex,
  buildWordIndex,
  hydrateWireEntries,
  searchEntries,
  countPostsWithTerm,
  stemWord,
} from '@/lib/search-index';
import TopLoadingBar from '@/components/TopLoadingBar';
import { GLOSSARY_LINK_TERMS } from '@/data/guide/glossary-link-terms';
import { CS_TERMS } from '@/lib/cs-terms';

// Suggestion pool: concept terms + glossary terms (deduped, lowercased keys)
const SUGGESTION_POOL: string[] = (() => {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of [...CS_TERMS.map((x) => x.term), ...GLOSSARY_LINK_TERMS.map((x) => x.term)]) {
    const k = t.toLowerCase();
    if (!seen.has(k)) { seen.add(k); out.push(t); }
  }
  return out;
})();
import SceneMark from '@/components/SceneMark';
import SemanticResults from './SemanticResults';
import SearchViews from '@/components/SearchViews';
import ConceptCard, { Mentions } from '@/components/ConceptCard';
import SearchBox from '@/components/SearchBox';
import { PinnedButton, SearchHit } from '@/components/PassageReader';
import TopicResults from '@/components/TopicResults';
import { queryShape, searchHref } from '@/lib/query-shape';
import { activeExpansions } from '@/lib/vocab';

const SOURCE_LABELS: Record<ContentSource, string> = {
  substack:  'Substack essay',
  gablog:    'GABlog post',
  book:      'Anthropomorphics',
  pdf:       'Essay',
  reddit:    'Reddit comment',
  twitter:   'X thread',
  chronicle: 'Chronicle · Gans',
  ap:        'Anthropoetics · ref',
};
const SOURCE_COLORS: Record<ContentSource, string> = {
  substack:  'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  gablog:    'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  book:      'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  pdf:       'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  reddit:    'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  twitter:   'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  // Reference tier — muted; color (and amber especially) is for Katz sources
  chronicle: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  ap:        'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
};

const RECENT_KEY = 'csc-recent-searches';
const MAX_RECENT = 8;
function getRecent(): string[] {
  if (typeof window === 'undefined') return [];
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch { return []; }
}
function saveRecent(q: string) {
  const r = getRecent().filter((s) => s !== q);
  r.unshift(q);
  localStorage.setItem(RECENT_KEY, JSON.stringify(r.slice(0, MAX_RECENT)));
}

// ── Highlight matching terms in a text node ──────────────────────────────────
// Edit distance capped at 3 — enough to catch typos in GA vocabulary
function editDistance(a: string, b: string, cap = 3): number {
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => i);
  for (let j = 1; j <= b.length; j++) {
    let prev = dp[0];
    dp[0] = j;
    for (let i = 1; i <= a.length; i++) {
      const tmp = dp[i];
      dp[i] = Math.min(dp[i] + 1, dp[i - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[a.length];
}

// Vocabulary terms close to a failed query — substring match or a query word
// within edit distance 2 of a term word.
function suggestTerms(q: string, limit = 5): string[] {
  // Strip quotes and operators the search syntax may have added
  const ql = q.toLowerCase().replace(/["'\u201c\u201d]/g, '').replace(/\b(and|or|not)\b/g, ' ').trim();
  if (ql.length < 3) return [];
  const qWords = ql.split(/\s+/).filter((w) => w.length >= 4);
  const scored: { term: string; score: number }[] = [];
  for (const term of SUGGESTION_POOL) {
    const tl = term.toLowerCase();
    let score = 0;
    if (tl.includes(ql) || ql.includes(tl)) score = 3;
    else {
      for (const qw of qWords) {
        for (const tw of tl.split(/\s+/)) {
          const d = editDistance(qw, tw, 2);
          if (d <= 1) score = Math.max(score, 2);
          else if (d === 2 && qw.length >= 6) score = Math.max(score, 1);
        }
      }
    }
    if (score > 0) scored.push({ term, score });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit).map((x) => x.term);
}

// ── Query commit ─────────────────────────────────────────────────────────────
// A plain query is an AND of its terms (broad, forgiving). Wrapping a query in
// "quotes" makes it a strict exact-phrase search — the contiguous phrase must
// appear in the text. (Previously every query was auto-wrapped as a phrase but
// matched leniently, so "exact phrase" returned loose all-word matches.)
function commitQuery(raw: string): string {
  // Smart quotes (iOS/macOS auto-punctuation, pastes from the site's own
  // typographic text) must count as phrase operators — every downstream
  // consumer (parseQuery, the grep gate, highlighting) expects straight ".
  return raw.trim().replace(/[“”„‟]/g, '"');
}

const PAGE_SIZE = 30;

// ── "Did you mean" helpers ────────────────────────────────────────────────────
function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const curr = [i];
    for (let j = 1; j <= n; j++) {
      curr[j] = a[i - 1] === b[j - 1]
        ? prev[j - 1]
        : 1 + Math.min(prev[j], curr[j - 1], prev[j - 1]);
    }
    prev.splice(0, prev.length, ...curr);
  }
  return prev[n];
}

function findClosestTerm(term: string, vocab: string[]): string | null {
  if (term.length < 4) return null;
  const stemmed = stemWord(term);
  let best: string | null = null;
  let bestDist = 2; // only suggest if within 2 edits
  for (const w of vocab) {
    if (w.length < 4) continue;
    if (Math.abs(w.length - term.length) > bestDist + 1) continue;
    // Quick first-char filter (most typos don't change first letter)
    if (w[0] !== term[0] && w[0] !== stemmed[0]) continue;
    const d = Math.min(levenshtein(term, w), levenshtein(stemmed, w));
    if (d > 0 && d < bestDist) { bestDist = d; best = w; }
    if (d === 1) break; // can't improve on edit-distance 1
  }
  return best;
}

export default function SearchPageClient({
  entries,
  totalPosts,
  resume,
  initialQ,
  initialView,
}: {
  initialQ: string;
  initialView: 'exact' | 'similar' | null;
  resume: boolean;
  entries: SearchEntry[];
  totalPosts: number;
}) {
  const liveDebounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const router = useRouter();
  const [query, setQuery] = useState(initialQ);
  // Which reading of the query leads the page. Unset = decided by the query's
  // shape (a sentence leads with similar passages, anything shorter with
  // exact words); the reader's tab choice, or ?view=, overrides it.
  const [viewPick, setViewPick] = useState(initialView);
  const view: 'exact' | 'similar' = viewPick ?? (queryShape(query) === 'sentence' ? 'similar' : 'exact');
  const askSuggested = !viewPick && queryShape(query) === 'question';
  const [committed, setCommitted] = useState(initialQ ? commitQuery(initialQ) : '');
  const [page, setPage] = useState(0);
  // Never show a spelling correction or empty state for a query still loading.
  const [resolvedQuery, setResolvedQuery] = useState('');
  const isSearching = resolvedQuery !== committed || committed !== commitQuery(query);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [corpusCount, setCorpusCount] = useState<number | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  // What other readers search — from the anonymous search log (best-effort).
  const [popularSearches, setPopularSearches] = useState<string[]>([]);
  // Result ordering: relevance (default) or by publication date.
  const [sort, setSort] = useState<'relevance' | 'newest' | 'oldest'>('relevance');

  // Full-corpus phrase scan (/api/grep). The local index only phrase-matches
  // each text's opening, so phrase queries with thin local results get one
  // server pass over FULL content — keyed to the committed query, never fired
  // per keystroke.
  type GrepData = {
    phrase: string;
    totalPosts: number;
    totalOccurrences: number;
    refPosts?: number;
    refOccurrences?: number;
    posts: { slug: string; title: string; source: string; date: string; count: number; snippet: string }[];
  };
  const [grep, setGrep] = useState<GrepData | null>(null);
  const [grepStatus, setGrepStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');

  // The meaning section runs on SETTLED queries only (~1s after the last
  // commit), so live typing never hits the embedding endpoint; explicit
  // operators suppress it — power users asked for exactness, not neighbors.
  const [semanticQ, setSemanticQ] = useState('');

  useEffect(() => {
    fetch('/api/search-log')
      .then((r) => (r.ok ? r.json() : { terms: [] }))
      .then((d) => setPopularSearches((d.terms || []).map((t: { q: string }) => t.q).slice(0, 8)))
      .catch(() => {});
  }, []);

  // Source toggles — Reddit/X and Chronicles/AP are off by default and opt-in.
  // Reddit/X are already in the core index (filtered in/out); Chronicles/AP are
  // fetched lazily the first time they're switched on.
  // Reddit and X threads are no longer searchable from this page: the
  // "Also search" row that switched them on was removed (owner direction,
  // 2026-11-17 — the results header was far too busy).
  const includeThreads = false;
  const [includeArchives, setIncludeArchives] = useState(false);
  const [archiveEntries, setArchiveEntries] = useState<SearchEntry[]>([]);
  const [archiveLoading, setArchiveLoading] = useState(false);

  // Gans's Chronicles and Anthropoetics stay reachable from the one quiet
  // link in the count line, for this visit only (it is not remembered).
  const toggleArchives = () => setIncludeArchives((v) => !v);

  // Sources searched by meaning (semantic) mode — core (Adam's writing) is always
  // on; Reddit/X and Chronicles/AP are opt-in via the same toggles as keyword, so
  // the Chronicles don't flood meaning results unless explicitly asked for.
  const allowedSources = useMemo(() => {
    const s = ['substack', 'gablog', 'book', 'pdf'];
    if (includeThreads) s.push('reddit', 'twitter');
    if (includeArchives) s.push('chronicle', 'ap');
    return s;
  }, [includeThreads, includeArchives]);

  // Lazy-load the Chronicles + AP index the first time archives are enabled
  useEffect(() => {
    if (!includeArchives || archiveEntries.length > 0 || archiveLoading) return;
    setArchiveLoading(true);
    fetch(`/api/search-index?scope=archives&v=${process.env.NEXT_PUBLIC_INDEX_V}`)
      .then((r) => r.ok ? r.json() : Promise.reject())
      .then((d) => { if (Array.isArray(d.entries)) setArchiveEntries(hydrateWireEntries(d.entries)); })
      .catch(() => {})
      .finally(() => setArchiveLoading(false));
  }, [includeArchives, archiveEntries.length, archiveLoading]);

  // Separate inverted indexes for core and archives so the two corpora are
  // searched independently. Built client-side; archive index built only once
  // the archive entries have loaded.
  const coreWordIndex = useMemo<WordIndex>(() => buildWordIndex(entries), [entries]);
  const archiveWordIndex = useMemo<WordIndex>(() => buildWordIndex(archiveEntries), [archiveEntries]);

  useEffect(() => { setRecentSearches(getRecent()); }, []);
  useEffect(() => () => clearTimeout(liveDebounceRef.current), []);

  // Run search when the query or the active source set changes. Archives are
  // ADDITIVE — core results are computed independently and never displaced by
  // archive matches; archive results (when enabled) are appended after.
  useEffect(() => {
    if (!committed.trim()) {
      setResults([]);
      setCorpusCount(null);
      setResolvedQuery('');
      return;
    }
    let found = searchEntries(entries, committed, coreWordIndex).filter((r) => {
      const s = r.entry.source;
      if ((s === 'reddit' || s === 'twitter') && !includeThreads) return false;
      return true;
    });
    if (includeArchives && archiveEntries.length > 0) {
      found = found.concat(searchEntries(archiveEntries, committed, archiveWordIndex));
    }
    const cleanQ = committed.replace(/"/g, '').replace(/\b(AND|OR|NOT)\b/gi, '').trim();
    const firstTerm = cleanQ.split(/\s+/)[0];
    setResults(found);
    setPage(0);
    setCorpusCount(firstTerm && firstTerm === cleanQ ? countPostsWithTerm(entries, firstTerm) : null);
    setResolvedQuery(committed);
  }, [committed, entries, coreWordIndex, archiveEntries, archiveWordIndex, includeThreads, includeArchives]);

  // Sync URL
  useEffect(() => {
    const url = new URL(window.location.href);
    if (committed.trim()) {
      url.searchParams.set('q', committed.trim());
    } else {
      url.searchParams.delete('q');
    }
    url.searchParams.delete('mode');
    if (viewPick) url.searchParams.set('view', viewPick);
    else url.searchParams.delete('view');
    if (url.href !== window.location.href) window.history.replaceState(null, '', url);
  }, [committed, viewPick]);

  // Time with this search's results in view (only while the tab is visible).
  // Sent when the visitor moves on, and also each time the tab is hidden,
  // since a phone often never tells the page it is being closed.
  useEffect(() => {
    if (askSuggested || committed.trim().length < 2) return;
    let ms = 0;
    let since = document.visibilityState === 'visible' ? Date.now() : 0;
    let sent = 0;
    const pause = () => { if (since) { ms += Date.now() - since; since = 0; } };
    const send = () => {
      pause();
      const secs = Math.round(ms / 1000);
      if (secs >= sent + 2) { sent = secs; logStay(secs); }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') { if (!since) since = Date.now(); }
      else send();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', send);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', send);
      send();
    };
  }, [committed, view, askSuggested]);

  // Immediate commit (Enter, Search button, hint clicks, recent searches)
  const handleSubmit = useCallback((q: string) => {
    clearTimeout(liveDebounceRef.current);
    const picked = q === query ? viewPick : null;
    if (!picked && queryShape(q) === 'question') {
      router.push(searchHref(q, 'answer'));
      return;
    }
    setViewPick(picked);
    const normalized = commitQuery(q.trim());
    setCommitted(normalized);
    const raw = q.trim();
    if (raw) { saveRecent(raw); setRecentSearches(getRecent()); logAccountEvent({ type: 'query', q: raw, kind: 'search' }); }
    // An explicit submit means "show me results" — dismiss the phone keyboard
    // so it stops covering the top of the list.
    if (typeof document !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) {
      (document.activeElement as HTMLElement | null)?.blur?.();
    }
  }, [router, viewPick, query]);

  // Live search: normalize and commit after 100 ms of inactivity
  const handleInputChange = useCallback((value: string) => {
    setViewPick(null);
    setQuery(value);
    if (liveDebounceRef.current) clearTimeout(liveDebounceRef.current);
    if (!value.trim()) {
      setCommitted('');
      return;
    }
    liveDebounceRef.current = setTimeout(() => {
      setCommitted(commitQuery(value.trim()));
    }, 100);
  }, []);

  // (The per-source tabs were removed with the rest of the results-header
  // controls, owner direction 2026-11-17: the list is always every source.)
  const filtered = results;

  // Optional date ordering on top of relevance — 30 years of writing deserves
  // a chronological view. parse handles Chronicle-style ordinal dates.
  const visibleResults = useMemo(() => {
    if (sort === 'relevance') return filtered;
    const t = (d: string | null) => {
      if (!d) return null;
      const cleaned = d.replace(/(\d{1,2})(st|nd|rd|th)\b/gi, '$1');
      const parsed = new Date(cleaned).getTime();
      return isNaN(parsed) ? null : parsed;
    };
    return [...filtered].sort((a, b) => {
      const ta = t(a.entry.date);
      const tb = t(b.entry.date);
      if (ta === null && tb === null) return 0;
      if (ta === null) return 1;
      if (tb === null) return -1;
      return sort === 'newest' ? tb - ta : ta - tb;
    });
  }, [filtered, sort]);

  const totalPages = Math.ceil(visibleResults.length / PAGE_SIZE);
  const pageItems = visibleResults.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const postUrl = (slug: string) =>
    `/post/${slug}${committed.trim() ? `?q=${encodeURIComponent(committed.trim())}` : ''}`;

  const hasQuery = committed.trim().length > 0;
  const hasResults = visibleResults.length > 0;

  // Whether the current query is an explicit exact-phrase search (quoted)
  const quotedPhrase = hasQuery && committed.startsWith('"') && committed.endsWith('"') &&
    committed.length > 2;

  // User-typed operators (mid-query quotes or AND/OR/NOT) suppress the
  // universal meaning section; the zero-result rescue exists ONLY for that
  // suppressed path — gating the rescue on this (not on the semanticQ settle
  // timer) prevents mounting SemanticResults twice for the same query.
  const userOperators =
    (!quotedPhrase && /["“”]/.test(committed)) || /\b(AND|OR|NOT)\b/.test(committed);

  // "Did you mean" — only computed when results are empty
  const didYouMean = useMemo(() => {
    if (!committed || /[\s"]/.test(committed) || visibleResults.length > 0) return null;
    const clean = committed.replace(/"/g, '').replace(/\b(AND|OR|NOT)\b/gi, '').trim();
    const firstTerm = clean.split(/\s+/)[0];
    if (!firstTerm || firstTerm.length < 4) return null;
    return findClosestTerm(firstTerm, coreWordIndex.sortedVocab);
  }, [committed, visibleResults.length, coreWordIndex.sortedVocab]);

  // The bare phrase for the full-text scan and the meaning rescue: the quoted
  // segment if there is one, otherwise the query stripped of operators.
  const grepPhrase = useMemo(() => {
    const m = committed.match(/"([^"]{4,})"/);
    return (m ? m[1] : committed.replace(/\b(AND|OR|NOT)\b/gi, ' ').replace(/["“”]/g, ' '))
      .replace(/\s+/g, ' ')
      .trim();
  }, [committed]);

  // Fire the full-corpus scan for EVERY phrase-bearing query — the local
  // index only phrase-matches each text's opening ~20k chars, so even a
  // healthy-looking local result list silently misses deep-only occurrences
  // (the exact failure the scan exists to fix). Single terms already match
  // full content via the word index, so they skip it.
  useEffect(() => {
    setGrep(null);
    setGrepStatus('idle');
    if (!committed) return;
    if (!(quotedPhrase || committed.includes('"'))) return;
    if (grepPhrase.replace(/[^a-z0-9]/gi, '').length < 4) return;
    const ctl = new AbortController();
    setGrepStatus('loading');
    fetch(`/api/grep?q=${encodeURIComponent(grepPhrase)}&archives=${includeArchives ? '1' : '0'}`, { signal: ctl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => { setGrep(d); setGrepStatus('done'); })
      .catch(() => { if (!ctl.signal.aborted) setGrepStatus('error'); });
    return () => ctl.abort();
  }, [committed, quotedPhrase, grepPhrase, includeArchives]);

  // Single words skip the scan above (the word index already finds them), but
  // the reader still wants the headline number — how many times, in how many
  // texts. Fetch just those totals from the same (day-cached) endpoint once
  // typing settles; the result list is untouched.
  const [termTotals, setTermTotals] = useState<{ occ: number; posts: number } | null>(null);
  useEffect(() => {
    setTermTotals(null);
    const term = committed.trim();
    if (!term || quotedPhrase || /["“”\s]/.test(term) || /\b(AND|OR|NOT)\b/.test(term)) return;
    if (term.replace(/[^a-z0-9]/gi, '').length < 4) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/grep?q=${encodeURIComponent(term)}&archives=0`, { signal: ctl.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (!d || typeof d.totalOccurrences !== 'number') return;
          setTermTotals({
            occ: d.totalOccurrences - (d.refOccurrences ?? 0),
            posts: d.totalPosts - (d.refPosts ?? 0),
          });
        })
        .catch(() => {});
    }, 500);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [committed, quotedPhrase]);

  // Explicitly choosing similar passages overrides the operator default.
  useEffect(() => {
    setSemanticQ('');
    if (!committed) return;
    if (askSuggested || (userOperators && view !== 'similar')) return;
    const t = setTimeout(() => setSemanticQ(grepPhrase || committed), view === 'similar' ? 300 : 1000);
    return () => clearTimeout(t);
  }, [committed, userOperators, grepPhrase, view, askSuggested]);

  // Corpus-true occurrence counts by slug (overrides the opening-only N×)
  const grepCounts = useMemo(
    () => new Map((grep?.posts ?? []).map((p) => [p.slug, p.count])),
    [grep]
  );

  // Deep matches not already in the visible list — texts where the phrase
  // appears only past the opening the local index covers. Katz tier renders
  // under the main heading; Gans reference material under its own label.
  const deepMatches = useMemo(() => {
    if (!grep) return [];
    const seen = new Set(visibleResults.map((r) => r.entry.slug));
    return grep.posts.filter((p) => !seen.has(p.slug));
  }, [grep, visibleResults]);
  // Only the leading results count as a search. Background semantic
  // suggestions and a draft question waiting for Enter are not searches.
  const pending = useRef<{ key: string; q: string; mode: 'keyword' | 'meaning'; n?: number } | null>(null);
  const logged = useRef('');
  const flushSearch = useCallback(() => {
    const entry = pending.current;
    if (!entry || entry.key === logged.current) return;
    logged.current = entry.key;
    pending.current = null;
    logSearch(entry.q, entry.mode, entry.n);
  }, []);
  useEffect(() => {
    pending.current = null;
    const q = committed.trim().replace(/^["'“”]+|["'“”]+$/g, '').trim();
    if (!q) logged.current = '';
    if (askSuggested || isSearching || q.length < 2) return;
    const mode = view === 'similar' ? 'meaning' : 'keyword';
    const key = mode + ':' + q;
    if (logged.current === key) return;
    pending.current = { key, mode, q };
    const id = setTimeout(flushSearch, 1500);
    return () => clearTimeout(id);
  }, [committed, askSuggested, view, isSearching, flushSearch]);
  useEffect(() => {
    const entry = pending.current;
    if (entry?.mode === 'keyword') {
      entry.n = grepStatus === 'loading' && !visibleResults.length ? undefined : visibleResults.length + deepMatches.length;
    }
  });
  const meaningCount = useCallback((q: string, n: number) => {
    const entry = pending.current;
    if (entry?.mode === 'meaning' && (grepPhrase || committed).trim() === q) entry.n = n;
  }, [committed, grepPhrase]);
  useEffect(() => {
    window.addEventListener('pagehide', flushSearch);
    return () => {
      window.removeEventListener('pagehide', flushSearch);
      // An early result click is still a search. React's dev remount starts
      // a new pending entry before this microtask and must not log twice.
      const prior = pending.current;
      queueMicrotask(() => { if (prior === pending.current) flushSearch(); });
    };
  }, [flushSearch]);

  const deepKatz = useMemo(() => deepMatches.filter((p) => p.source !== 'chronicle' && p.source !== 'ap'), [deepMatches]);
  const deepRef = useMemo(() => deepMatches.filter((p) => p.source === 'chronicle' || p.source === 'ap'), [deepMatches]);

  // Vocabulary expansions in play (shared alias layer) — surfaced for trust.
  const expansions = useMemo(() => activeExpansions(committed), [committed]);


  // Screen-reader announcement — results were previously silent to AT.
  // Settled states only, debounced so as-you-type re-renders don't spam.
  const [announcement, setAnnouncement] = useState('');
  useEffect(() => {
    if (!committed) { setAnnouncement(''); return; }
    if (isSearching || grepStatus === 'loading') { setAnnouncement('Searching…'); return; }
    const t = setTimeout(() => {
      setAnnouncement(
        hasResults
          ? `${visibleResults.length} result${visibleResults.length === 1 ? '' : 's'} for ${committed}`
          : deepMatches.length > 0
          ? `${grep?.totalPosts ?? deepMatches.length} texts found by full-text scan`
          : `No results for ${committed}`
      );
    }, 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [committed, isSearching, grepStatus, hasResults, visibleResults.length, deepMatches.length]);

  return (
    <main className="max-w-4xl w-full mx-auto px-4 pt-6 pb-24 sm:py-10"
      onClickCapture={event => {
        // An immediate preview can happen before the search debounce expires.
        if (event.target instanceof Element && event.target.closest('[data-search-result]')) flushSearch();
      }}>
      {/* Always-mounted polite status region for screen readers */}
      <div className="sr-only" role="status" aria-live="polite">{announcement}</div>
      {/* Loading bar while the Chronicles/AP index streams in */}
      {archiveLoading && <TopLoadingBar label="Loading Chronicles & AP" />}
      {/* Search header — mode toggle + input pinned as ONE sticky unit, so
          results scroll under a single clean edge. (A separate sticky strip
          let the input slide up behind it and obscured it on mobile.)
          MUST be a direct child of main: sticky only travels within its
          parent, and main must NOT have overflow-x-hidden (any overflow
          on an ancestor disables position:sticky entirely).
          Solid background: backdrop-filter lags on mobile momentum scroll. */}
      <div className="sm:sticky sm:top-12 z-20 -mx-4 px-4 pt-3 pb-3 bg-[var(--background)] border-b border-gray-200 dark:border-gray-800">
        <SearchBox resume={resume} query={query} change={handleInputChange} submit={handleSubmit} picked={viewPick}
          beforeNavigate={() => {
            clearTimeout(liveDebounceRef.current);
            pending.current = null;
          }} />
        {/* The three readings of one query — the shape picked the first. */}
        {(query.trim() || committed) && (
          <div className="mt-2">
            <SearchViews
              q={query.trim() || committed}
              active={askSuggested ? 'answer' : view}
              onPick={(v) => {
                if (v === 'answer') {
                  clearTimeout(liveDebounceRef.current);
                  pending.current = null;
                  return false;
                }
                setViewPick(v);
                return true;
              }}
            />
          </div>
        )}
        <PinnedButton />
      </div>{/* end sticky search header */}

      {askSuggested && (
        <p className="my-5 text-sm">
          Choose <strong>Ask AI</strong>{' '}for a sourced answer. Keyword matches are shown below as you type.
        </p>
      )}
      {view === 'exact' && !askSuggested && hasQuery && !userOperators && !quotedPhrase && (
        <div className="mb-5">
          <Mentions term={committed} />
          <ConceptCard query={committed} className="mt-4" />
          <TopicResults query={committed} className="mt-6" />
        </div>
      )}

      {/* Similar passages lead when the query is a sentence (or the reader
          chose that view); exact-word results follow below. */}
      {hasQuery && view === 'similar' && (
        <section className="mt-5 mb-10">
          <h2 className="text-xs font-mono uppercase tracking-widest text-gray-900 dark:text-gray-100 mb-1">Meaning search</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
            Close wording first, then related passages.
          </p>
          {committed.replace(/\s/g, '').length < 2 ? (
            <p className="text-sm">Type at least two characters to find similar passages.</p>
          ) : semanticQ ? (
            <SemanticResults query={semanticQ} sources={allowedSources} noClientFallback onCount={meaningCount} />
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">Finding similar passages…</p>
          )}
          <h2 className="text-xs font-mono uppercase tracking-widest text-gray-900 dark:text-gray-100 mt-10">Keyword search</h2>
        </section>
      )}

      {/* Results area */}
      {hasQuery && (
        <>
          <div className="mb-4">
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm text-gray-500 flex items-center gap-2 flex-wrap">
                {hasResults ? (
                  <>
                    {grepStatus === 'done' && grep && grep.totalPosts - (grep.refPosts ?? 0) > 0 ? (
                      <span className="text-gray-900 dark:text-gray-100">
                        <span className="font-semibold tabular-nums">{(grep.totalOccurrences - (grep.refOccurrences ?? 0)).toLocaleString()}</span>
                        {' '}mention{grep.totalOccurrences - (grep.refOccurrences ?? 0) !== 1 ? 's' : ''} in{' '}
                        <span className="font-semibold tabular-nums">{(grep.totalPosts - (grep.refPosts ?? 0)).toLocaleString()}</span>
                        {' '}text{grep.totalPosts - (grep.refPosts ?? 0) !== 1 ? 's' : ''}
                      </span>
                    ) : termTotals && termTotals.posts > 0 ? (
                      <span className="text-gray-900 dark:text-gray-100">
                        <span className="font-semibold tabular-nums">{termTotals.occ.toLocaleString()}</span>
                        {' '}mention{termTotals.occ !== 1 ? 's' : ''} in{' '}
                        <span className="font-semibold tabular-nums">{termTotals.posts.toLocaleString()}</span>
                        {' '}text{termTotals.posts !== 1 ? 's' : ''}
                      </span>
                    ) : (
                      <>
                        <span className="font-medium text-gray-900 dark:text-gray-100">{visibleResults.length}</span>
                        <span>result{visibleResults.length !== 1 ? 's' : ''}</span>
                      </>
                    )}
                    {/* Word-level doc counts only make sense for term queries —
                        for phrases the full-text scan line below is the truth */}
                    {corpusCount !== null && grepStatus !== 'done' && !termTotals && !(quotedPhrase || committed.includes('"')) && (
                      <span className="hidden sm:inline text-gray-400 dark:text-gray-500">
                        · in <span className="text-gray-600 dark:text-gray-300">{corpusCount}</span>{' '}of {totalPosts} Katz texts
                      </span>
                    )}
                    {grepStatus === 'done' && grep && (grep.refOccurrences ?? 0) > 0 && (
                      <span className="text-gray-400 dark:text-gray-500">
                        {grep.totalPosts - (grep.refPosts ?? 0) > 0 ? '' : `0 in Katz texts`}
                        {(grep.refOccurrences ?? 0) > 0 && (
                          includeArchives ? (
                            <>
                              {' '}(+{grep.refOccurrences}× in Gans reference,{' '}
                              <button
                                onClick={toggleArchives}
                                className="underline decoration-dotted underline-offset-2 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                                title="Leave Chronicles & Anthropoetics out of the results"
                              >
                                hide
                              </button>
                              )
                            </>
                          ) : (
                            <>
                              {' '}(
                              <button
                                onClick={toggleArchives}
                                className="underline decoration-dotted underline-offset-2 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                                title="Include Chronicles & Anthropoetics in results"
                              >
                                +{grep.refOccurrences}× in Gans reference — include
                              </button>
                              )
                            </>
                          )
                        )}
                      </span>
                    )}
                    {expansions.length > 0 && (
                      <span className="hidden sm:inline text-xs text-gray-400 dark:text-gray-500">
                        also matching {expansions.flatMap((e) => e.aliases).join(', ')}
                      </span>
                    )}
                    {/* Mode indicator: shows when query was auto-wrapped as phrase */}
                    {quotedPhrase && (
                      <span className="text-[11px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-600 border border-amber-200 font-mono">
                        exact phrase
                      </span>
                    )}
                  </>
                ) : isSearching || grepStatus === 'loading' ? (
                  'Searching…'
                ) : deepMatches.length > 0 ? (
                  <>
                    <span className="font-medium text-gray-900 dark:text-gray-100">{grep?.totalPosts ?? deepMatches.length}</span>
                    <span>
                      text{(grep?.totalPosts ?? 0) !== 1 ? 's' : ''} by full-text scan · {grep?.totalOccurrences}× corpus-wide
                    </span>
                  </>
                ) : (
                  // The dedicated no-results block below carries the message
                  ''
                )}
              </div>
              {hasResults && (
                <div className="flex items-center gap-2 flex-shrink-0">
                  <select
                    value={sort}
                    onChange={(e) => { setSort(e.target.value as typeof sort); setPage(0); }}
                    aria-label="Sort results"
                    className="text-base sm:text-xs border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-1.5 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 flex-shrink-0"
                  >
                    <option value="relevance">Relevance</option>
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {hasResults && (
            <div className={RESULT_LIST}>
              {pageItems.map(({ entry, contextSnippet, occurrences }: SearchResult) => (
                <SearchHit key={entry.slug} slug={entry.slug} href={postUrl(entry.slug)}
                  title={entry.title} text={contextSnippet} query={committed}>
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span className={`text-[11px] px-2 py-0.5 rounded-full whitespace-nowrap ${SOURCE_COLORS[entry.source]}`}>
                      {SOURCE_LABELS[entry.source]}
                    </span>
                    {entry.date && <span className="text-xs text-gray-400">{entry.date}</span>}
                    <span className="text-xs text-gray-400">{entry.readingTime} min read</span>
                    {(grepCounts.get(entry.slug) ?? occurrences) > 0 && (
                      <span className="text-xs text-gray-400">
                        {grepCounts.get(entry.slug) ?? occurrences} mention{(grepCounts.get(entry.slug) ?? occurrences) === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>
                </SearchHit>
              ))}
            </div>
          )}


          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8 flex-wrap">
              <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}
                className="min-h-[44px] px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                ← Prev
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => {
                  if (i === 0 || i === totalPages - 1 || Math.abs(i - page) <= 1) {
                    return (
                      <button key={i} onClick={() => setPage(i)}
                        className={`w-10 h-10 text-sm rounded-xl transition-colors ${i === page ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900' : 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400'}`}>
                        {i + 1}
                      </button>
                    );
                  }
                  if ((i === 1 && page > 3) || (i === totalPages - 2 && page < totalPages - 4)) {
                    return <span key={i} className="px-1 text-gray-400">…</span>;
                  }
                  return null;
                })}
              </div>
              <button onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page === totalPages - 1}
                className="min-h-[44px] px-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                Next →
              </button>
              <span className="w-full text-center text-xs text-gray-400">
                {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, filtered.length)} of {filtered.length}
              </span>
            </div>
          )}

          {/* Deeper matches — the full-text scan found the phrase in texts the
              opening-only local index missed (long Chronicles, AP articles). */}
          {grepStatus === 'loading' && hasResults && (
            <p className="mt-6 text-center text-xs text-gray-400 dark:text-gray-500">
              Scanning full texts…
            </p>
          )}
          {deepMatches.length > 0 && (
            <div className={hasResults ? 'mt-8' : 'mt-2'}>
              {deepKatz.length > 0 && (
                <>
                  <p className="text-[11px] font-mono uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-3">
                    {hasResults ? 'Deeper matches — full-text scan' : 'Found by full-text scan'}
                  </p>
                  <div className={RESULT_LIST}>
                    {deepKatz.map((p) => (
                      <SearchHit key={p.slug} slug={p.slug} href={postUrl(p.slug)}
                        title={p.title} text={p.snippet} query={committed}>
                        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                          <span className={`text-[11px] px-2 py-0.5 rounded-full whitespace-nowrap ${SOURCE_COLORS[p.source as ContentSource] ?? 'bg-gray-100 text-gray-600'}`}>
                            {SOURCE_LABELS[p.source as ContentSource] ?? p.source}
                          </span>
                          {p.date && <span className="text-xs text-gray-400">{p.date}</span>}
                          <span className="text-xs text-gray-400">{p.count} mention{p.count === 1 ? '' : 's'}</span>
                        </div>
                      </SearchHit>
                    ))}
                  </div>
                </>
              )}
              {/* Gans reference tier — present when the archives toggle is on,
                  always below and labeled, never blended */}
              {deepRef.length > 0 && (
                <div className={deepKatz.length > 0 ? 'mt-6' : ''}>
                  <p className="text-[11px] font-mono uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-3">
                    Reference — Eric Gans (Chronicles · Anthropoetics)
                  </p>
                  <div className={RESULT_LIST}>
                    {deepRef.map((p) => (
                      <SearchHit key={p.slug} slug={p.slug} href={postUrl(p.slug)}
                        title={p.title} text={p.snippet} query={committed}>
                        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                          <span className={RESULT_TAG}>
                            {p.source === 'chronicle' ? 'Chronicle · Gans' : 'Anthropoetics · ref'}
                          </span>
                          {p.date && <span className="text-xs text-gray-400">{p.date}</span>}
                          <span className="text-xs text-gray-400">{p.count} mention{p.count === 1 ? '' : 's'}</span>
                        </div>
                      </SearchHit>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* No results — waits for the full-text scan so we never claim
              "no results" while deeper matches are about to appear. Renders
              BEFORE the meaning section so a zero-hit query is explained
              first — semantic passages without that context read as wrong
              keyword results. */}
          {!hasResults && !isSearching && visibleResults.length === 0 &&
           grepStatus !== 'loading' && deepMatches.length === 0 && (
            <div className="text-center py-12 text-gray-400">
              <p className="text-base mb-2">{quotedPhrase ? 'No exact match' : 'No keyword matches'} for {committed}</p>
              {didYouMean && (
                <p className="text-sm mb-3">
                  Did you mean{' '}
                  <button
                    onClick={() => { setQuery(didYouMean); handleSubmit(didYouMean); }}
                    className="text-blue-600 hover:underline font-medium"
                  >
                    {didYouMean}
                  </button>
                  ?
                </p>
              )}
              <p className="text-sm">
                {quotedPhrase
                  ? 'These words were searched as one exact phrase. Try fewer words.'
                  : 'Try fewer words.'}
              </p>

              {/* Nearby vocabulary terms */}
              {!askSuggested && !quotedPhrase && suggestTerms(committed).length > 0 && (
                <div className="mt-6">
                  <p className="text-xs mb-2">Close vocabulary terms:</p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {suggestTerms(committed).map((t) => (
                      <button
                        key={t}
                        onClick={() => { setQuery(t); handleSubmit(t); }}
                        className="px-3 py-1.5 rounded-full border border-gray-200 dark:border-gray-700 text-xs text-gray-600 dark:text-gray-400 hover:border-gray-400 dark:hover:border-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors"
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Meaning rescue — only when the universal meaning section is
                  suppressed by operators: an exact search that found nothing
                  still deserves the closest real passages. Gating on
                  userOperators (not the semanticQ settle timer) means exactly
                  ONE SemanticResults ever mounts per query — no double fetch,
                  no heading flip mid-load. */}
              {userOperators && view !== 'similar' && (
                <div className="mt-10 text-left">
                  <p className="text-[11px] font-mono uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-3 text-center">
                    Closest similar passages
                  </p>
                  <SemanticResults query={grepPhrase || committed} sources={allowedSources} noClientFallback />
                </div>
              )}
              {!askSuggested && !quotedPhrase && recentSearches.length > 0 && (
                <div className="mt-6">
                  <p className="text-xs mb-2">Recent searches:</p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {recentSearches.map((s) => (
                      <button key={s} onClick={() => { setQuery(s); handleSubmit(s); }}
                        className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded text-xs text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700">
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Passages by meaning — the second half of the one search: streams
              in ~1s after the query settles; operators suppress it. Sits after
              the no-results explanation so rescue passages never masquerade
              as keyword matches. */}
          {semanticQ && view !== 'similar' && (
            <div className={hasResults || deepMatches.length > 0 ? 'mt-10' : 'mt-6'}>
              <p className="text-[11px] font-mono uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-3">
                {hasResults || deepMatches.length > 0 ? 'Meaning search' : 'Closest passages by meaning'}
              </p>
              <SemanticResults query={semanticQ} sources={allowedSources} noClientFallback />
            </div>
          )}
        </>
      )}

      {/* Empty state — keyword mode */}
      {!hasQuery && (
        <div className="text-center py-8 text-gray-400">
          <div className="flex justify-center mb-6">
            <SceneMark size={88} spin speed={1} className="text-gray-300 dark:text-gray-600" />
          </div>
          <p className="text-sm mb-1 text-gray-500 dark:text-gray-400">
            Search across {totalPosts} Katz texts
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-600 mb-6">
            Substack · GABlog · Books · Essays &amp; Articles
            {' · '}
            <Link href="/verify" className="hover:text-gray-600 dark:hover:text-gray-400 underline decoration-dotted underline-offset-2">
              verify a quote
            </Link>
          </p>
          <Link href="/past-questions" className="inline-flex min-h-11 items-center text-sm text-[var(--accent)] mb-4 hover:underline">Past AI questions →</Link>
          {recentSearches.length > 0 && (
            <div>
              <p className="text-xs mb-3 text-gray-400">Recent searches</p>
              <div className="flex flex-wrap justify-center gap-2">
                {recentSearches.map((s) => (
                  <button key={s} onClick={() => { setQuery(s); handleSubmit(s); }}
                    className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded text-xs text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {popularSearches.length > 0 && (
            <div className={recentSearches.length > 0 ? 'mt-5' : ''}>
              <p className="text-xs mb-3 text-gray-400">What readers search</p>
              <div className="flex flex-wrap justify-center gap-2">
                {popularSearches.map((s) => (
                  <button key={s} onClick={() => { setQuery(s); handleSubmit(s); }}
                    className="px-2 py-1 border border-gray-200 dark:border-gray-700 rounded text-xs text-gray-600 dark:text-gray-400 hover:border-gray-400 dark:hover:border-gray-500 transition-colors">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
