import { NextResponse } from 'next/server';
import type { NextFetchEvent, NextRequest } from 'next/server';
import redirects from '@/data/slug-redirects.json';
import { getUser, isOwnerUser } from '@/lib/auth';
import { createHash } from 'node:crypto';
import { aiAgentKind, aiCrawlerFamily, assistantTarget, machineClient } from '@/lib/ai-agents';
import { CONCEPT_TITLES } from '@/lib/cs-terms';
import { getKV } from '@/lib/kv';

// AI crawlers and agents may never run the browser tracker.
// Count their requests here — per family per day, plus which paths each
// family fetches — for the "AI systems reading the archive" panel on
// /analytics. Discard raw user agents and never log query strings.
async function countCrawler(family: string, path: string, concept?: string): Promise<void> {
  try {
    const kv = getKV();
    if (!kv) return;
    const dk = `crawler:day:${new Date().toISOString().slice(0, 10)}`;
    const pipe = kv.pipeline();
    pipe.hincrby(dk, family, 1);
    pipe.expire(dk, 60 * 60 * 24 * 400);
    pipe.zincrby(`crawler:paths:${family}`, 1, path);
    const target = aiAgentKind(family) === 'live' && assistantTarget(path);
    if (target) {
      pipe.lpush('assistant:recent', JSON.stringify({ t: Date.now(), family, target, concept }));
      pipe.ltrim('assistant:recent', 0, 199);
      pipe.expire('assistant:recent', 7 * 86400);
    }
    await pipe.exec();
  } catch {
    /* best-effort — never affect the response */
  }
}

// Machine access: the endpoints /llms.txt advertises (bulk download, per-text
// JSON/Markdown, search and quote verification), plus scripted clients
// fetching pages. These are people working on the archive through a program
// or a model, and no client tracker sees them. Counted here because the proxy
// runs ahead of the CDN cache. Per endpoint and client per day, which texts
// were fetched, and a HyperLogLog of distinct sources per day (a keyed hash of
// the address goes into the estimator; neither address nor hash is stored).
const MACHINE: [RegExp, string][] = [
  [/^\/api\/download\/?$/, 'download'],
  [/^\/api\/corpus\/?$/, 'index'],
  [/^\/api\/corpus\/[^/]+\/?$/, 'text'],
  [/^\/api\/semantic\/?$/, 'semantic'],
  [/^\/api\/grep\/?$/, 'grep'],
  [/^\/api\/verify\/?$/, 'verify'],
  [/^\/(llms\.txt|corpus-manifest\.json|openapi\.json)$/, 'guide'],
];

async function countMachine(endpoint: string, client: string, slug: string | null, ip: string): Promise<void> {
  try {
    const kv = getKV();
    if (!kv) return;
    const day = new Date().toISOString().slice(0, 10);
    const dk = `machine:day:${day}`;
    const ttl = 60 * 60 * 24 * 400;
    const pipe = kv.pipeline();
    pipe.hincrby(dk, `${endpoint}|${client}`, 1);
    pipe.expire(dk, ttl);
    if (slug) pipe.zincrby('machine:texts', 1, slug);
    if (ip) {
      const who = createHash('sha256').update(`${ip}|${process.env.STUDY_KEY ?? ''}`).digest('hex').slice(0, 16);
      pipe.pfadd(`machine:who:${day}`, who);
      pipe.expire(`machine:who:${day}`, ttl);
    }
    await pipe.exec();
  } catch {
    /* best-effort — never affect the response */
  }
}

// Old source-prefixed slug → current canonical slug (generated at build by
// scripts/generate-posts-cache.ts). Post URLs were standardized — the source
// prefix was stripped (/post/pdf-there-is-no-economy → /post/there-is-no-economy-pdf)
// — so already-shared links get a permanent (308) redirect to the new URL.
const MAP = redirects as Record<string, string>;

// In Next 16 "Middleware" is "Proxy"; the runtime contract is unchanged.
export function proxy(request: NextRequest, event: NextFetchEvent) {
  // The last matcher entry routes AI-agent requests through here (and only
  // those — readers and search engines never touch the proxy for it). Count
  // in the background and fall through to the normal handling below.
  // ?_probe is the self-test: it answers with the classification instead of
  // the page and never counts toward a real family (?_probe=count exercises
  // the write under the throwaway family "probe", which the console ignores).
  const ua = request.headers.get('user-agent');
  const family = aiCrawlerFamily(ua);
  const isOwnerReq = isOwnerUser(getUser(request)) || (!!process.env.STUDY_KEY && request.cookies.get('csc-study')?.value === process.env.STUDY_KEY);
  {
    const p = request.nextUrl.pathname;
    const endpoint = MACHINE.find(([re]) => re.test(p))?.[1];
    const client = machineClient(ua);
    // The site's own pages call search and verification from the browser;
    // those are readers, already counted. The archive download is the
    // exception: a person taking the whole corpus is what this measures.
    const ownPage = request.headers.get('sec-fetch-site') === 'same-origin';
    const scripted = !family && client !== 'Browser' && client !== 'Unnamed program';
    if (request.method !== 'OPTIONS' && !isOwnerReq && request.nextUrl.searchParams.get('_probe') === null) {
      const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim();
      if (endpoint && (!ownPage || endpoint === 'download')) {
        const slug = endpoint === 'text' ? decodeURIComponent(p.split('/')[3] ?? '').slice(0, 120) : null;
        event.waitUntil(countMachine(endpoint, client, slug, ip));
      } else if (!endpoint && scripted && p !== '/mcp' && !/\.[a-z0-9]{2,5}$/i.test(p)) {
        const slug = p.startsWith('/post/') ? decodeURIComponent(p.slice(6)).slice(0, 120) : null;
        event.waitUntil(countMachine('pages', client, slug, ip));
      }
    }
  }
  if (family) {
    const p = request.nextUrl.pathname;
    const probe = request.nextUrl.searchParams.get('_probe');
    if (probe !== null) {
      if (probe === 'count') event.waitUntil(countCrawler('probe', p.slice(0, 200)));
      return NextResponse.json({ aiAgent: family });
    }
    const isPage = p !== '/mcp' && (!/\.[a-z0-9]{2,5}$/i.test(p) || p.endsWith('.txt') || p.endsWith('.xml')); // /mcp calls have their own log
    if (isPage && !isOwnerReq && request.method !== 'OPTIONS' &&
        !/^\/(?:analytics|study|tutoring-notes|my-study|past-questions|ask\/shared)(?:\/|$)/.test(p)) {
      const slug = p === '/ask' ? request.nextUrl.searchParams.get('concept') : null;
      const concept = slug && Object.hasOwn(CONCEPT_TITLES, slug) ? CONCEPT_TITLES[slug] : undefined;
      event.waitUntil(countCrawler(family, p.slice(0, 200), concept));
    }
  }

  // /study → /analytics: the console moved (owner direction, 2026-11-16).
  // Permanent redirect, query preserved so the ?key= flow still lands.
  if (request.nextUrl.pathname === '/study' || request.nextUrl.pathname.startsWith('/study/')) {
    const url = request.nextUrl.clone();
    url.pathname = '/analytics' + request.nextUrl.pathname.slice('/study'.length);
    return NextResponse.redirect(url, 308);
  }

  // /analytics — the owner's private console. Gated here, before any
  // rendering. Three ways in, checked in order:
  //   1. The owner's Google session (signed csc-session cookie, owner email —
  //      src/lib/auth.ts; proxy runs on the Node runtime in Next 16, so the
  //      HMAC verify works here).
  //   2. The long-lived key cookie.
  //   3. ?key= once (checked against the STUDY_KEY env var); sets the cookie.
  // Everything else sees a plain 404. Fails CLOSED when nothing is configured
  // — the repo is public, so the key can only ever live in the environment.
  // The cookie is set for the whole site (path '/') because the raw-log API
  // GETs check it too (src/lib/analytics-auth.ts).
  if (request.nextUrl.pathname === '/analytics' || request.nextUrl.pathname.startsWith('/analytics/')) {
    if (isOwnerUser(getUser(request))) {
      return NextResponse.next();
    }
    const key = process.env.STUDY_KEY;
    if (key && request.cookies.get('csc-study')?.value === key) {
      return NextResponse.next();
    }
    if (key && request.nextUrl.searchParams.get('key') === key) {
      const url = request.nextUrl.clone();
      url.searchParams.delete('key');
      const res = NextResponse.redirect(url);
      res.cookies.set('csc-study', key, {
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 365,
        path: '/',
      });
      return res;
    }
    return new NextResponse('Not found', { status: 404 });
  }

  // /tutoring-notes — the owner's private study notes. Same gate as
  // /analytics minus the legacy key: the owner's Google session or nothing.
  // Signed-out visitors go through sign-in and land back here; any other
  // signed-in account sees a plain 404. The page re-checks the session too.
  if (request.nextUrl.pathname === '/tutoring-notes') {
    const user = getUser(request);
    if (isOwnerUser(user)) {
      return NextResponse.next();
    }
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = '/api/auth/google';
      url.search = '?next=/tutoring-notes';
      return NextResponse.redirect(url);
    }
    return new NextResponse('Not found', { status: 404 });
  }

  const m = request.nextUrl.pathname.match(/^\/(post|api\/corpus)\/([^/]+)\/?$/);
  if (m) {
    const base = m[1];
    const slug = decodeURIComponent(m[2]);
    const canonical = MAP[slug];
    if (canonical) {
      const url = request.nextUrl.clone();
      url.pathname = `/${base}/${canonical}`;
      return NextResponse.redirect(url, 308);
    }
  }
  return NextResponse.next();
}

// Match ONLY legacy source-prefixed slugs (the redirect-map keys). Canonical
// /post/* slugs never start with a source word, so they don't match → skip
// middleware → stay ISR-cached (the page sets generateStaticParams). Legacy
// slugs 308-redirect to their canonical URL here.
// NOTE: matcher entries MUST be static string literals (no const/template).
export const config = {
  matcher: [
    '/post/:slug(chronicle-.*|gablog-.*|ap-.*|substack-.*|reddit-.*|twitter-.*|pdf-.*|book-.*|lecture-.*)',
    '/api/corpus/:slug(chronicle-.*|gablog-.*|ap-.*|substack-.*|reddit-.*|twitter-.*|pdf-.*|book-.*|lecture-.*)',
    '/study',
    '/study/:path*',
    '/analytics',
    '/analytics/:path*',
    '/tutoring-notes',
    // Machine endpoints (every client), counted in proxy() above.
    '/api/download',
    '/api/corpus',
    '/api/corpus/:slug',
    '/api/semantic',
    '/api/grep',
    '/api/verify',
    '/llms.txt',
    '/corpus-manifest.json',
    '/openapi.json',
    // AI crawlers/agents ONLY (user-agent condition) — everyone else skips
    // the proxy on these paths, exactly as before. Tokens mirror
    // src/lib/ai-agents.ts; the value is matched against the whole header.
    {
      source: '/((?!api|_next/static|_next/image|favicon.ico).*)',
      has: [
        {
          type: 'header',
          key: 'user-agent',
          value:
            '.*(ChatGPT-User|Claude-User|Perplexity-User|MistralAI-User|OAI-SearchBot|Claude-SearchBot|PerplexityBot|DuckAssistBot|YouBot|GPTBot|ClaudeBot|anthropic-ai|Claude-Web|meta-externalagent|Amazonbot|Bytespider|CCBot|cohere-ai|Diffbot|python-requests|python-httpx|Python-urllib|aiohttp|Scrapy|curl/|Wget/|node-fetch|undici|axios/|Go-http-client|okhttp|[Ll]ang[Cc]hain|[Ll]lama[Ii]ndex|[Ff]irecrawl|[Jj]ina|[Cc]rawl4|[Tt]avily).*',
        },
      ],
    },
  ],
};
