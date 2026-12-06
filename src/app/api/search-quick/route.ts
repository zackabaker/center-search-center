import { getPublicPosts } from '@/lib/parser';
import { ARCHIVAL_SOURCES } from '@/lib/types';
import { buildSearchEntries, buildWordIndex, searchEntries, type SearchEntry, type WordIndex } from '@/lib/search-index';

// The first screen of keyword results, worked out on the server, so a reader
// on a phone sees results at once instead of waiting for the full search
// index (~3.5 MB) to download and unpack. The /search page shows these while
// the index loads, then the in-browser search takes over unchanged.
// Same index and ranking as the browser: the core corpus, threads left out
// (they are off by default there too).

let built: { entries: SearchEntry[]; index: WordIndex } | null = null;
function core() {
  if (!built) {
    const posts = getPublicPosts().filter(
      (p) => !ARCHIVAL_SOURCES.includes(p.source) && p.source !== 'reddit' && p.source !== 'twitter',
    );
    const entries = buildSearchEntries(posts);
    built = { entries, index: buildWordIndex(entries) };
  }
  return built;
}

export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get('q') ?? '').trim().slice(0, 200);
  if (q.length < 2) return Response.json({ q, total: 0, results: [] });
  const { entries, index } = core();
  const found = searchEntries(entries, q, index);
  return Response.json(
    {
      q,
      total: found.length,
      results: found.slice(0, 10).map((r) => ({
        slug: r.entry.slug,
        title: r.entry.title,
        source: r.entry.source,
        date: r.entry.date,
        snippet: r.contextSnippet,
      })),
    },
    { headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800, max-age=300' } },
  );
}
