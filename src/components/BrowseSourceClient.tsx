'use client';

import { useState, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ARCHIVAL_SOURCES, type ContentSource } from '@/lib/types';
import { publishedYear as fmtYear } from '@/app/browse/catalog';
import { useReadingList } from '@/hooks/useReadingList';

// Slim post shape — the server page maps full posts down to this so the
// client payload stays small (full content previously made /browse/chronicle
// an ~12 MB page). searchText is the lowercased opening of the text, enough
// for keyword filtering; full-text search lives at /search, and exports
// fetch complete texts on demand from /api/corpus.
export interface BrowsePost {
  slug: string;
  title: string;
  date: string | null;
  order: number | null;
  source: ContentSource;
  excerpt: string;
  wordCount: number;
  searchText: string;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const PAGE_SIZE = 50;

const TOPIC_CHIPS = [
  'the center', 'resentment', 'deferral', 'sovereignty', 'succession',
  'the sacred', 'scapegoating', 'language', 'AI', 'media',
  'money', 'power', 'technology', 'governance', 'originary',
];

const SOURCE_LABELS: Record<string, string> = {
  gablog:    'GABlog', substack: 'Substack', book: 'Book',
  pdf:       'Essay', reddit: 'Reddit', twitter: 'X',
  ap:        'AP Journal', chronicle: 'CLR',
};
function fmtWords(n: number): string {
  if (n < 1000) return `~${n}w`;
  return `~${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
}

function highlightText(text: string, query: string): React.ReactNode {
  if (!query.trim()) return text;
  const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, i) =>
    i % 2 === 1
      ? <mark key={i} className="bg-yellow-200 dark:bg-yellow-700/60 text-yellow-900 dark:text-yellow-100 rounded-sm px-0.5">{part}</mark>
      : part
  );
}

function groupByYear(posts: BrowsePost[]): [string, BrowsePost[]][] {
  const groups = new Map<string, BrowsePost[]>();
  for (const p of posts) {
    const year = p.date ? (fmtYear(p.date)?.toString() ?? 'Undated') : 'Undated';
    if (!groups.has(year)) groups.set(year, []);
    groups.get(year)!.push(p);
  }
  // The input is already ordered by the reader's chosen direction.
  return [...groups.entries()];
}

async function fetchFullContent(slug: string): Promise<string> {
  try {
    const r = await fetch(`/api/corpus/${slug}`);
    if (!r.ok) return '[text unavailable]';
    const d = await r.json();
    return typeof d.content === 'string' ? d.content : '[text unavailable]';
  } catch {
    return '[text unavailable]';
  }
}

async function compileToText(posts: BrowsePost[], wcMap: Map<string, number>): Promise<string> {
  // Full texts are fetched on demand — they are not shipped with the page
  const contents = await Promise.all(posts.map((p) => fetchFullContent(p.slug)));
  const contentBySlug = new Map(posts.map((p, i) => [p.slug, contents[i]]));
  return compileToTextSync(posts, wcMap, contentBySlug);
}

function compileToTextSync(posts: BrowsePost[], wcMap: Map<string, number>, contentBySlug: Map<string, string>): string {
  const header = [
    'CENTER STUDY CENTER — COMPILED READING',
    `Generated: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`,
    `Posts: ${posts.length}`,
    '═'.repeat(56),
    '',
  ].join('\n');

  const sections = posts.map((p) => [
    `Title:  ${p.title}`,
    `Source: ${SOURCE_LABELS[p.source] ?? p.source}`,
    `Date:   ${p.date ?? 'n.d.'}`,
    `Words:  ${fmtWords(wcMap.get(p.slug) ?? 0)}`,
    `URL:    https://center.study/post/${p.slug}`,
    '',
    contentBySlug.get(p.slug) ?? '',
    '',
    '─'.repeat(56),
    '',
  ].join('\n'));

  return header + sections.join('\n');
}

// ── Props ─────────────────────────────────────────────────────────────────────

interface Props {
  posts: BrowsePost[];
  source: string;
  totalCount: number;
}

// ── Main component ────────────────────────────────────────────────────────────

function readYear(value: string | null) {
  return value && /^(19|20)\d{2}$/.test(value) ? Number(value) : '';
}

// YearNav changes only the query string. Reset filter state for the new
// range without reading request-time searchParams on the server page.
export default function BrowseSourceClient(props: Props) {
  const sp = useSearchParams();
  const from = readYear(sp.get('from'));
  const to = readYear(sp.get('to'));
  return <Index key={props.source + '-' + from + '-' + to} {...props} from={from} to={to} />;
}

function Index({ posts, source, totalCount, from, to }: Props & { from: number | ''; to: number | '' }) {
  const results = useRef<HTMLDivElement>(null);
  const [primaryOnly, setPrimaryOnly] = useState(false);
  const [query, setQuery]         = useState('');
  const [sortBy, setSortBy]       = useState<'newest' | 'oldest' | 'longest'>('newest');
  const [yearFrom, setYearFrom]   = useState(from);
  const [yearTo, setYearTo]       = useState(to);
  const [page, setPage]           = useState(0);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected]   = useState<Set<string>>(new Set());

  const { isSaved, toggle: toggleSave } = useReadingList();

  // Pre-compute word counts once
  const wcMap = useMemo(
    () => new Map(posts.map((p) => [p.slug, p.wordCount])),
    [posts]
  );

  // Available years for the range filter
  const availableYears = useMemo(() => {
    const years = new Set<number>();
    posts.forEach((p) => { if (p.date) { const y = fmtYear(p.date); if (y) years.add(y); } });
    return [...years].sort((a, b) => a - b);
  }, [posts]);

  const hasDates = availableYears.length > 0;
  // ── Filtering + sorting ──────────────────────────────────────────────────
  const filtered = useMemo(() => {
    let result = [...posts];
    const q = query.trim().toLowerCase();

    if (source === 'all' && primaryOnly) {
      result = result.filter(p => !ARCHIVAL_SOURCES.includes(p.source));
    }

    if (q) {
      result = result.filter((p) =>
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.searchText.includes(q)
      );
    }
    if (yearFrom !== '' || yearTo !== '') {
      result = result.filter(p => {
        const y = fmtYear(p.date);
        return y !== null && (yearFrom === '' || y >= yearFrom) && (yearTo === '' || y <= yearTo);
      });
    }

    result.sort((a, b) => {
      if (sortBy === 'longest') return b.wordCount - a.wordCount;
      if (a.order === null && b.order === null) return a.title.localeCompare(b.title);
      if (a.order === null) return 1;
      if (b.order === null) return -1;
      return sortBy === 'newest' ? b.order - a.order : a.order - b.order;
    });

    return result;
  }, [posts, source, primaryOnly, query, yearFrom, yearTo, sortBy]);

  const isFiltering = primaryOnly || query.trim().length > 0 || yearFrom !== '' || yearTo !== '';
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const displayPosts = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const yearGroups = sortBy === 'longest' || !hasDates ? null : groupByYear(displayPosts);
  function goToPage(next: number) {
    setPage(next);
    results.current?.focus({ preventScroll: true });
    results.current?.scrollIntoView({ block: 'start' });
  }

  // ── Selection helpers ────────────────────────────────────────────────────
  const toggleSelect = useCallback((slug: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  }, []);

  const selectAll = () => setSelected(prev => new Set([...prev, ...displayPosts.map(p => p.slug)]));
  const clearSelected = () => setSelected(new Set());

  const exitSelectMode = () => { setSelectMode(false); clearSelected(); };

  const handleDownload = async () => {
    const selectedPosts = posts.filter((p) => selected.has(p.slug));
    if (!selectedPosts.length) return;
    const text = await compileToText(selectedPosts, wcMap);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `center-study-${selectedPosts.length}-posts.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = async () => {
    const selectedPosts = posts.filter((p) => selected.has(p.slug));
    if (!selectedPosts.length) return;
    // Open the window synchronously (popup blockers require a user gesture),
    // then fill it once the texts have been fetched.
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write('<p style="font-family:sans-serif;color:#666">Compiling texts…</p>');
    const text = await compileToText(selectedPosts, wcMap);
    win.document.write(`
      <html><head><title>Center Study — ${selectedPosts.length} posts</title>
      <style>
        body { font-family: Georgia, serif; max-width: 700px; margin: 40px auto; padding: 0 20px; color: #111; line-height: 1.7; }
        pre { white-space: pre-wrap; font-family: inherit; font-size: 1rem; }
        @media print { body { margin: 0; } }
      </style></head>
      <body><pre>${text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</pre>
      <script>window.print();</script></body></html>
    `);
    win.document.close();
  };

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleQuery = (val: string) => { setQuery(val); setPage(0); };
  const handleSort  = (val: 'newest' | 'oldest' | 'longest') => { setSortBy(val); setPage(0); };
  const handleYearFrom = (val: number | '') => { setYearFrom(val); setPage(0); };
  const handleYearTo   = (val: number | '') => { setYearTo(val);   setPage(0); };

  const clearAll = () => {
    setQuery('');
    setPrimaryOnly(false);
    setSortBy('newest');
    setYearFrom('');
    setYearTo('');
    setPage(0);
  };

  const backParam = `?back=/browse/${source}`;
  const showSource = source === 'all' || source === 'threads';

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div>

      {/* ── Toolbar row ── */}
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        {/* Search input */}
        <div className="relative basis-full sm:basis-auto sm:flex-1 min-w-0">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none"
            xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text" value={query}
            onChange={(e) => handleQuery(e.target.value)}
            aria-label="Filter titles and opening passages"
            placeholder="Filter titles and opening passages…"
            className="w-full min-h-11 pl-9 pr-8 py-2 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-base sm:text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent"
          />
          {query && (
            <button aria-label="Clear search" onClick={() => handleQuery('')}
              className="absolute right-0 w-11 h-11 grid place-items-center top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 p-0.5 rounded">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Sort */}
        <select
          aria-label="Sort texts"
          value={sortBy}
          onChange={(e) => handleSort(e.target.value as 'newest' | 'oldest' | 'longest')}
          className="min-h-11 py-2 pl-3 pr-7 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-base sm:text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none cursor-pointer"
          style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 8px center' }}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="longest">Longest first</option>
        </select>

        {/* Select mode toggle */}
        <button
          onClick={() => { setSelectMode((v) => !v); clearSelected(); }}
          aria-pressed={selectMode}
          className={`min-h-11 px-4 py-2 border text-sm font-medium transition-colors ${
            selectMode
              ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 border-transparent'
              : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-400 dark:hover:border-gray-500 bg-white dark:bg-gray-900'
          }`}
        >
          Select
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm mb-4">
        {hasDates && availableYears.length > 1 && (
          <div className="flex items-center gap-3">
            <select className="min-h-11 text-base sm:text-sm bg-[var(--background)] border-b border-[var(--hairline)]"
              aria-label="Earliest year" value={yearFrom}
              onChange={e => handleYearFrom(readYear(e.target.value))}>
              <option value="">From…</option>
              {availableYears.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <span aria-hidden="true" className="text-[var(--ink-2)]">–</span>
            <select className="min-h-11 text-base sm:text-sm bg-[var(--background)] border-b border-[var(--hairline)]"
              aria-label="Latest year" value={yearTo}
              onChange={e => handleYearTo(readYear(e.target.value))}>
              <option value="">To…</option>
              {[...availableYears].reverse().map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        )}
        {source === 'all' && (
          <label className="flex items-center gap-2 cursor-pointer min-h-11">
            <input type="checkbox" checked={primaryOnly}
              onChange={e => { setPrimaryOnly(e.target.checked); setPage(0); }} />
            Exclude reference works
          </label>
        )}
        <details className="group">
          <summary className="edition-link min-h-11 flex items-center cursor-pointer group-open:underline">Filter by subject</summary>
          <div className="flex flex-wrap gap-x-5">
            {TOPIC_CHIPS.map(topic => {
              const active = query.toLowerCase() === topic.toLowerCase();
              return (
                <button key={topic} type="button" aria-pressed={active} className="edition-link min-h-11 aria-pressed:underline"
                  onClick={() => handleQuery(active ? '' : topic)}>{topic}</button>
              );
            })}
          </div>
        </details>
        {(isFiltering || sortBy !== 'newest') && (
          <button onClick={clearAll} className="edition-link min-h-11 underline">Reset filters</button>
        )}
      </div>
      {isFiltering && (
        <p role="status" className="edition-muted mb-4 [overflow-wrap:anywhere]">
          {filtered.length.toLocaleString('en-US')} of {totalCount.toLocaleString('en-US')} texts
          {query.trim() && <> · <Link href={`/search?q=${encodeURIComponent(query.trim())}`} className="edition-link">Search full text →</Link></>}
        </p>
      )}

      {/* ── Selection toolbar ── */}
      {selectMode && (
        <div className={`flex flex-wrap items-center gap-3 mb-4 p-3 border transition-all ${
          selected.size > 0
            ? 'border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30'
            : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900'
        }`}>
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex-shrink-0">
            {selected.size > 0 ? `${selected.size} selected` : 'Select posts to compile'}
          </span>
          <div className="flex items-center gap-2 ml-auto flex-wrap">
            {selected.size > 0 ? (
              <>
                <button onClick={selectAll}
                  className="min-h-11 text-sm px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-400 dark:hover:border-gray-500 transition-colors">
                  Select these {displayPosts.length}
                </button>
                <button onClick={clearSelected}
                  className="min-h-11 text-sm px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-500 hover:border-gray-400 transition-colors">
                  Clear
                </button>
                <button onClick={handleDownload}
                  className="min-h-11 text-sm px-3 py-1.5 rounded-lg bg-gray-900 dark:bg-white text-white dark:text-gray-900 hover:opacity-80 transition-opacity font-medium flex items-center gap-1.5">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Download .txt
                </button>
                <button onClick={handlePrint}
                  className="min-h-11 text-sm px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors font-medium flex items-center gap-1.5">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  Print
                </button>
              </>
            ) : (
              <>
                <button onClick={selectAll}
                  className="min-h-11 text-sm px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-400 dark:hover:border-gray-500 transition-colors">
                  Select these {displayPosts.length}
                </button>
                <button onClick={exitSelectMode}
                  className="min-h-11 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-600 dark:hover:text-gray-400 transition-colors">
                  Cancel
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Empty state ── */}
      {displayPosts.length === 0 && (
        <div className="py-16 text-center">
          <p className="edition-muted mb-3">{yearFrom && yearTo && yearFrom > yearTo ? 'The first year is later than the last. Choose a wider range.' : 'No texts match these filters.'}</p>
          <button onClick={clearAll}
            className="text-xs text-blue-600 dark:text-blue-400 hover:underline">
            Clear all filters
          </button>
        </div>
      )}

      <div ref={results} tabIndex={-1} className="scroll-mt-24 focus:outline-none" role="region" aria-label="Texts">
        {(yearGroups ?? [['', displayPosts] as const]).map(([year, rows]) => (
          <section key={year}>
            {year && <h2 className="edition-label mt-8 mb-3">{year}</h2>}
            <div className="border-t border-[var(--foreground)]">
              {rows.map(post => (
                <PostRow
                  key={post.slug}
                  post={post}
                  backParam={backParam}
                  wc={post.wordCount}
                  query={query}
                  isSelected={selected.has(post.slug)}
                  onToggleSelect={toggleSelect}
                  isSaved={isSaved(post.slug)}
                  onToggleSave={() => toggleSave({ slug: post.slug, title: post.title, source: post.source, date: post.date, savedAt: '' })}
                  selectMode={selectMode}
                  showSource={showSource}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* ── Pagination ── */}
      {totalPages > 1 && (
        <div className="mt-6 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex gap-2">
            <button
              onClick={() => goToPage(page - 1)}
              disabled={page === 0}
              className="inline-flex items-center gap-1.5 min-h-11 px-4 py-2 border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              ← Previous
            </button>
            <button
              onClick={() => goToPage(page + 1)}
              disabled={page === totalPages - 1}
              className="inline-flex items-center gap-1.5 min-h-11 px-4 py-2 border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              Next →
            </button>
          </div>
          <span className="text-sm text-[var(--ink-2)]">
            Page {page + 1} of {totalPages}
          </span>
        </div>
      )}
    </div>
  );
}

// ── PostRow ───────────────────────────────────────────────────────────────────

interface PostRowProps {
  post: BrowsePost;
  backParam: string;
  wc: number;
  query: string;
  isSelected: boolean;
  onToggleSelect: (slug: string) => void;
  isSaved: boolean;
  onToggleSave: () => void;
  selectMode: boolean;
  showSource: boolean;
}

function PostRow({
  post, backParam, wc, query, isSelected, onToggleSelect,
  isSaved, onToggleSave, selectMode, showSource,
}: PostRowProps) {
  return (
    <div className={`group flex items-start gap-2 py-5 transition-colors border-b border-[var(--hairline)] ${
      isSelected ? 'bg-blue-50 dark:bg-blue-950/20' : ''
    }`}>

      {/* Checkbox (select mode) */}
      {selectMode && (
        <button
          onClick={() => onToggleSelect(post.slug)}
          className={`relative flex-shrink-0 mt-1 w-6 h-6 after:absolute after:-inset-2.5 border transition-colors ${
            isSelected
              ? 'bg-blue-600 border-blue-600'
              : 'border-gray-300 dark:border-gray-600 hover:border-blue-400'
          } flex items-center justify-center`}
          aria-label={`Select ${post.title}`} aria-pressed={isSelected}
        >
          {isSelected && (
            <svg className="w-2.5 h-2.5 text-white" viewBox="0 0 10 10" fill="none">
              <path d="M1.5 5l2.5 2.5L8.5 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          )}
        </button>
      )}

      {/* Main content — clicking goes to post */}
      <Link
        href={`/post/${post.slug}${backParam}`}
        className="flex-1 min-w-0 block [overflow-wrap:anywhere]" prefetch={false}
      >
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[13px] leading-5 text-[var(--ink-2)]">
          {showSource && <span className="edition-label">{SOURCE_LABELS[post.source] ?? post.source}</span>}
          {post.date && <span>{post.date}</span>}
          <span>{Math.max(1, Math.ceil(wc / 230))} min read</span>
        </div>
        <h3 className="font-serif font-medium text-xl sm:text-2xl leading-tight mt-1 mb-2 group-hover:text-[var(--accent)]">
          {highlightText(post.title, query)}
        </h3>
        <p className="edition-muted line-clamp-2">{highlightText(post.excerpt, query)}</p>
      </Link>

      {/* Bookmark button */}
      <button
        onClick={(e) => { e.stopPropagation(); onToggleSave(); }}
        title={isSaved ? 'Remove from reading list' : 'Save to reading list'}
        aria-label={`${isSaved ? 'Remove from reading list' : 'Save to reading list'} — ${post.title}`}
        aria-pressed={isSaved}
        className={`shrink-0 w-11 h-11 grid place-items-center transition-colors hover:text-[var(--accent)] ${isSaved ? 'text-[var(--accent)]' : 'text-[var(--ink-2)]'}`}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={isSaved ? 0 : 2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
        </svg>
      </button>
    </div>
  );
}
