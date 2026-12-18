import { GLOSSARY } from '@/data/guide/glossary';
import glossary from '@/data/guide/concept-glossary.json';
import { getPublicPosts } from '@/lib/parser';
import { ARCHIVAL_SOURCES } from '@/lib/types';
import { buildSearchEntries, toWireEntries } from '@/lib/search-index';

// The client-side search index as a separately cached JSON document.
// Previously this was serialized into the /search page HTML (~16 MB),
// blocking first paint. As a separate fetch it loads async, gzips well,
// and the browser + CDN cache it across visits.
//
// Entries go over the wire in the slim WireSearchEntry format — snippet text
// plus only the words not derivable from it; the client rebuilds contentWords,
// titleWords and excerpt via hydrateWireEntries (see search-index.ts).

export async function GET(request: Request) {
  // Default scope is the core corpus (+ threads, which are filtered in/out
  // client-side). scope=archives returns the Chronicles + AP Journal index,
  // fetched lazily only when the reader toggles those sources into search.
  const url = new URL(request.url);
  const scope = url.searchParams.get('scope');
  const wantArchives = scope === 'archives';
  // ?v=<build token> — pure cache-buster (value ignored; data is build-baked).
  // Versioned requests cache as immutable; the site rolls the token per
  // deploy, so "cached after the first visit" is finally true.
  const versioned = url.searchParams.has('v');

  const posts = getPublicPosts()
    .filter((p) => wantArchives ? ARCHIVAL_SOURCES.includes(p.source) : !ARCHIVAL_SOURCES.includes(p.source))
    .sort((a, b) => {
      if (a.date && b.date) return new Date(b.date).getTime() - new Date(a.date).getTime();
      if (a.date && !b.date) return -1;
      if (!a.date && b.date) return 1;
      return a.title.localeCompare(b.title);
    });

  if (scope === 'guide') {
    const titles = posts.filter(p => p.source !== 'reddit' && p.source !== 'twitter')
      .map(({ title, slug }) => ({ title, slug }));
    const concepts = Object.entries(glossary).map(([slug, g]) => ({
      slug, quote: g.definitionQuote, author: g.definitionAuthor, title: g.definitionSource,
      source: g.definitionSlug, passage: g.passages[0],
    }));
    const terms = GLOSSARY.map(({ term, slug, concept, definitionQuote, definitionSlug, definitionSource }) => ({
      term, slug, concept,
      ...(!concept && { quote: definitionQuote, source: definitionSlug, title: definitionSource }),
    }));
    return Response.json({ titles, concepts, terms }, {
      headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' },
    });
  }

  let entries = buildSearchEntries(posts);
  // scope=lite: title-searchable skeleton (~2% of the full payload) so the
  // first search is instant; the client streams the full index behind it.
  if (scope === 'lite') {
    entries = entries.map((e) => ({ ...e, contentWords: [], snippetContent: '', excerpt: '' }));
  }

  // The archive index covers 1,070 texts (855 Chronicles + 215 AP) and is
  // opt-in/secondary, so it's trimmed hard to keep the lazy download small
  // (was ~6.5 MB gzip). contentWords — the per-post unique-word list that
  // drives matching — is the bulk, so it's capped to the first 300 words of
  // each text; snippetContent (phrase match + snippet display) to 2,500 chars.
  // Effect: archive search matches on each text's opening (~first 1,000 words),
  // where the subject is established. The PRIMARY corpus is indexed in full.
  if (wantArchives) {
    for (const e of entries) {
      e.snippetContent = e.snippetContent.slice(0, 2500);
      e.contentWords = e.contentWords.slice(0, 300);
    }
  }

  return Response.json(
    { entries: toWireEntries(entries), totalPosts: posts.length },
    {
      headers: {
        'Cache-Control': versioned
          ? 'public, max-age=31536000, immutable, s-maxage=31536000'
          : 'public, s-maxage=3600, stale-while-revalidate=86400, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      },
    }
  );
}
