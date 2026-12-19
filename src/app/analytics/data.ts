import { summarizeAccess } from './ai/access';
import { type SearchAction, actionFor, actionLabel, activityPath, timingFor } from '@/lib/search-events';
import { after } from 'next/server';
import { getKV } from '@/lib/kv';
import { getPostBySlug, getPublicPosts } from '@/lib/parser';
import { aiAgentKind, aiReferrer, isAiProduct, type AiAgentKind } from '@/lib/ai-agents';
import {
  deriveBeginFunnel, deriveCoReads, deriveLandings, deriveSearchOutcomes, deriveSourceQuality,
  readerSessions, sourceName,
  type BeginFunnel, type CoRead, type LandingRow, type Ref, type SearchOutcome, type SourceRow,
} from './derive';

// Data layer for /analytics, the owner's private console. Pulls every
// store the site writes — the durable daily aggregates (activity:day:*,
// search:day:*, convert:*), the all-time counters and ZSETs, and the two
// capped raw logs — and shapes them for one server render. Gated upstream in
// src/proxy.ts; nothing here is reachable without the key.

export type DayRow = {
  day: string; // YYYY-MM-DD (UTC, matching every ingest key)
  views: number | null; // null = before activity logging began
  viewsMine: number;
  uniq: number | null; // every tab that ran the page's JavaScript — bots included
  // People, as best the day can be counted: sessions that produced a real
  // input (from 2026-11-18), and before that the "engaged" estimate — visits
  // that came from somewhere or did more than load one page.
  readers: number | null;
  activeTabs?: number | null; // confirmed human tab-days only, never the older engagement estimate
  searches: number;
  searchesMine: number;
  opens: number;
  reads: number;
  readsMine: number; // owner's own reads (":mine" shadow counter)
  follows: number;
  listens: number; // Share pressed on a text opened from Discover (readers only; from 2026-12-09)
  shares: number;  // any other Share press (readers only)
  returns: number | null; // returning readers; null before reader-only counting reaches the day
};

export type TermRow = { q: string; n: number };
export type TopPost = { slug: string; title: string; source: string; n: number };
export type SearchHit = { q: string; mode: string; mine: boolean; t: number; sid?: string; n?: number };
export type BeginHit = {
  id: string;          // saved path id → /begin/p/<id>
  interests: string[];
  text?: string;       // the visitor's free-text background (capped at write)
  n: number;           // texts in the generated path
  fb: boolean;         // true when the model failed and top-score fallback ran
  mine: boolean;
  sid?: string;
  t: number;
};
export type PeopleHit = { q: string; t: number; mine: boolean; sid?: string; term: string };
export type AskHit = {
  q: string;
  a: string;           // the AI's answer (capped at write; aLen holds full length)
  aLen?: number;
  cut?: boolean;       // answer hit max_tokens
  concept?: string;    // asked from a concept page
  fresh?: boolean;     // explicit regenerate
  weak?: boolean;      // the answer reads like "the archive doesn't cover this"
  t: number;
};

export type SessionEvent = {
  t: number;
  action?: SearchAction;
  type: 'action' | 'page' | 'search' | 'read' | 'follow' | 'begin' | 'pick' | 'stay' | 'listen' | 'share' | 'save';
  label: string;
  href?: string;
  mode?: string;
  n?: number; // searches: how many results came back, when known; stay: seconds
};

export type Mover = { slug: string; label: string; cur: number; prev: number }; // views, this 7d vs the 7 before
export type MachineRow = { client: string; d1: number; d7: number; d30: number; by: Record<string, number> }; // by = endpoint → 30d
export type Machine = {
  rows: MachineRow[];
  endpoints: Record<string, { d7: number; d30: number }>;
  sources7: number; // distinct sources (estimated), 7d
  sources30: number;
  texts: (Ref & { n: number })[]; // most-fetched texts, all time
};
export type CrawlerRow = {
  family: string;
  kind: AiAgentKind | null;
  d1: number;
  d7: number;
  d30: number;
  topPaths: (Ref & { n: number })[];
};
// Read depth for one text over the window: n = reader sessions that reported,
// reachXX = of those, how many got at least that far down.
export type DepthPost = {
  slug: string;
  title: string;
  n: number;
  reach50: number;
  reach75: number;
  done: number;
  lingered: number; // stayed 90s+
};

export type ReadHit = { title: string; href?: string; t: number; sid?: string };
export type DaySummary = {
  day: string;
  rv: number;     // reader visits (sessions with a real tap, key or mouse move)
  full: number;   // …that went past one page, searched or read
  m: number;      // …on phones
  d: number;      // …on larger screens
  langs: Record<string, number>; // browser language (logged from 2026-12-03)
  srch: number;   // reader searches
  opened: number; // …that opened a result or text
  read: number;   // …that led to a finished text
  ret: number;    // reader visits from a browser back after 1–30 days
  retAll: number; // every return ping that day, bots included
  retSrc: Record<string, number>; // reader returns by first-visit source slug
  saved: boolean; // from the saved summary rather than the live trail
};

export type SearchDay = {
  day: string;   // YYYY-MM-DD in ET — the day as the owner experiences it
  n: number;
  nAsk: number;
  sids: number;  // distinct searcher tabs that day (0 = none carried an id)
  nOpened: number; // searches followed by opening a text or concept page
  nRead: number;   // searches followed by finishing a text (the "read" bar)
  items: (SearchHit & { out?: 'opened' | 'read' })[]; // chronological within the day
};

export type SessionView = {
  campaign?: string;
  id: string;
  sid?: string; // the raw tab id — several episodes can share one (live only)
  kind: 'live' | 'legacy'; // legacy = pre-sid, reconstructed from search bursts
  start: number;
  end: number;
  mins: number;
  mine: boolean;
  crawler: boolean;
  ref?: string;
  ai?: string;          // the AI assistant that referred this visit, if any
  device?: 'm' | 'd';   // phone vs. larger (sessions since 2026-11-17)
  human?: boolean;      // produced a real input — pointer, touch, wheel or key
  pages: number;
  texts: number;
  searches: number;
  badges: string[];
  score: number;
  events: SessionEvent[];
  eventsTotal: number;
  /** Active seconds and deepest point reached, per text ("time" trail events; from 2026-12-09). */
  times?: Record<string, { secs: number; depth: number }>;
};

export type StudyData = {
  generatedAt: number;
  days: DayRow[]; // newest first, 30 rows
  weeklySearches: { week: string; n: number; mine: number }[]; // oldest first
  searchTotal: number;
  viewTotal: number;
  termsAll: TermRow[];
  peopleHits: PeopleHit[];
  searchDays: SearchDay[]; // readers' searches, day by day (ET), newest first
  recentReads: ReadHit[];  // the last texts actually read (≥50% + ≥90s)
  beginPaths: BeginHit[]; // generated reading paths (/begin), newest first
  askAnswers: AskHit[];   // recent Ask Q+A pairs (ask:log), newest first
  engaged7: number;       // distinct visitor sids, last 7d, ≥2 events or a referrer
  topRecent: TopPost[]; // rolling two-month window
  topAll: TopPost[];
  sessions: SessionView[];    // the 150 most notable, for the explorer
  activityDays: Record<string, number>[]; // owner-excluded path counts, same offsets as days
  trailStart: number;
  allSessions: SessionView[]; // every visit in the retained window (server-side only)
  episodes: Record<string, { id: string; start: number; end: number }[]>; // a tab's visits, by sid
  activitySince: string; // first day with activity data
  // --- "what's working / what isn't" (see derive.ts) ---
  sources: SourceRow[];
  aiRef: {
    total7: number;
    prev7: number;
    total30: number;
    byProduct: { name: string; n: number }[];
  };
  landings: LandingRow[];
  coReads: CoRead[];
  beginFunnel: BeginFunnel;
  searchOutcome: SearchOutcome; // keyword searches, last 14d
  followPosts: (Ref & { n: number })[]; // texts whose readers clicked a follow link
  movers: Mover[];
  access: ReturnType<typeof summarizeAccess>;
  crawlers: CrawlerRow[];
  machine: Machine;
  depthPosts: DepthPost[];
  completion: { n: number; reach75: number }; // all texts, 30d
  missing: { path: string; n: number }[]; // 404s, 14d
  devices: { m: number; d: number };
  // The same mix among readers only (sessions with a real tap, key or mouse
  // move), from the retained trail; languages logged from 2026-12-03.
  readerMix: { since: number; sessions: number; m: number; d: number; langs: { l: string; n: number }[] };
  // Reader numbers per UTC day, newest first: from the raw trail while it
  // still holds the day, else from the summary saved when the day closed.
  daySummaries: DaySummary[];
  // Returning readers (not yours) over 30 days by the site that first sent
  // them; recorded from 2026-12-05, earlier returns count as "unknown".
  returnSources: { src: string; n: number }[];
  returns30: number;
  returnPings30: number;
  returnsSince: string; // first day the reader-only return count covers
  langs: { l: string; n: number }[];
  weakAsks: number;
};

const SOURCE_LABEL: Record<string, string> = {
  substack: 'Substack', gablog: 'GABlog', book: 'Anthropomorphics', pdf: 'Essay',
  reddit: 'Thread', twitter: 'Thread', chronicle: 'Chronicle', ap: 'Anthropoetics', lecture: 'Lecture',
};

// People the owner watches for in queries — his own names first, then the
// GA-blogosphere figures readers look up. Longest match wins so "zack baker"
// doesn't double-report as "zack".
const PEOPLE_WATCH = [
  'zack baker', 'zachary baker', 'dennis bouvard', 'adam katz', 'eric gans',
  'nick land', 'bouvard', 'katz', 'gans', 'zack', 'baker', 'taimur',
  'truepeers', 'carlson', 'xenosystems', 'vassar', 'moldbug', 'yarvin', 'pablo',
].sort((a, b) => b.length - a.length);

function watchTerm(q: string): string | null {
  const norm = q.toLowerCase();
  for (const term of PEOPLE_WATCH) {
    if (new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(norm)) return term;
  }
  return null;
}

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function parseRows(rows: unknown[]): Record<string, unknown>[] {
  return rows
    .map((r) => {
      try { return typeof r === 'string' ? JSON.parse(r) : r; } catch { return null; }
    })
    .filter((r): r is Record<string, unknown> => !!r && typeof r === 'object');
}

function utcDay(offset: number): string {
  return new Date(Date.now() - offset * 86_400_000).toISOString().slice(0, 10);
}

function postTitle(path: string): { label: string; href?: string } | null {
  if (!path.startsWith('/post/')) return null;
  const slug = path.split('/')[2] ?? '';
  const post = slug ? getPostBySlug(slug) : null;
  return post ? { label: post.title, href: `/post/${slug}` } : { label: path, href: path };
}

const CLEAN_PATH = /^\/(?![/\\])/;

// Human detection (a real input per session) went live during 2026-11-17, so
// the first complete day of it is the 18th. From then on a day's readers are
// its human sessions and a session must be human to count as a reader; before
// that both fall back to the engaged heuristic.
export const HUMAN_DAY = '2026-11-18';
export const HUMAN_EPOCH = Date.parse(`${HUMAN_DAY}T00:00:00Z`);

type RawActivity = { firstMs?: number; totalMs?: number; campaign?: string; sid: string; path: string; mine?: boolean; ref?: string; ev?: string; d?: string; l?: string; h?: boolean; t: number };
type RawSearch = { q: string; mode: string; mine: boolean; n?: number; sid?: string; t: number };

function buildSessions(activity: RawActivity[], searches: RawSearch[], begins: BeginHit[]): SessionView[] {
  const bySid = new Map<string, { a: RawActivity[]; s: RawSearch[]; b: BeginHit[] }>();
  for (const e of activity) {
    const g = bySid.get(e.sid) ?? { a: [], s: [], b: [] };
    g.a.push(e);
    bySid.set(e.sid, g);
  }
  for (const e of searches) {
    if (!e.sid) continue;
    const g = bySid.get(e.sid) ?? { a: [], s: [], b: [] };
    g.s.push(e);
    bySid.set(e.sid, g);
  }
  for (const e of begins) {
    if (!e.sid) continue;
    const g = bySid.get(e.sid) ?? { a: [], s: [], b: [] };
    g.b.push(e);
    bySid.set(e.sid, g);
  }

  // A tab's sid lives in sessionStorage, which survives tab restores — a
  // phone tab reopened over a week stitches into one "169-hour visit". So a
  // session here is an EPISODE: one sid's events with no half-hour silence
  // inside. Each episode gets its own card, duration and score.
  const EPISODE_GAP = 30 * 60_000;
  type Raw = { t: number; a?: RawActivity; s?: RawSearch; b?: BeginHit };

  const out: SessionView[] = [];
  for (const [sid, g] of bySid) {
    const stream: Raw[] = [
      ...g.a.map((a): Raw => ({ t: a.t, a })),
      ...g.s.map((s): Raw => ({ t: s.t, s })),
      ...g.b.map((b): Raw => ({ t: b.t, b })),
    ].sort((x, y) => x.t - y.t);

    const episodes: Raw[][] = [];
    let cur: Raw[] = [];
    for (const r of stream) {
      if (cur.length > 0 && r.t - cur[cur.length - 1].t > EPISODE_GAP) {
        episodes.push(cur);
        cur = [];
      }
      cur.push(r);
    }
    if (cur.length > 0) episodes.push(cur);

    // Once a tab has produced a real input it stays "human" — the flag lives
    // in sessionStorage with the sid, so later episodes inherit it.
    let sidHuman = false;

    episodes.forEach((ep, epIdx) => {
      const events: SessionEvent[] = [];
      let ref: string | undefined;
      const readPaths = new Set<string>();
      const postPaths = new Set<string>();
      const follows: string[] = [];
      const terms = new Set<string>();
      let pages = 0;
      let nSearches = 0;
      let nBegins = 0;
      let mine = false;
      // First-visit / returning signals (ev 'new' / 'return:<gap>' from
      // ConvertTracker's trail mirror) become badges, not timeline rows.
      let firstVisit = false;
      let returnGap: number | null = null;
      let device: 'm' | 'd' | undefined;
      const times: Record<string, { secs: number; depth: number }> = {};

      for (const r of ep) {
        if (r.a) {
          const e = r.a;
          if (e.mine) mine = true;
          if (e.ref && !ref) ref = e.ref;
          if (e.d === 'm' || e.d === 'd') device = e.d;
          if (e.h || e.ev === 'human') sidHuman = true;
          if (e.ev) {
            const action = actionFor(e.ev);
            if (action) {
              events.push({ t: e.t, type: 'action', action, label: actionLabel(action, timingFor(action, e)) });
            } else if (e.ev === 'read') {
              readPaths.add(e.path);
              const p = postTitle(e.path);
              events.push({ t: e.t, type: 'read', label: p?.label ?? e.path, href: CLEAN_PATH.test(e.path) ? p?.href ?? e.path : undefined });
            } else if (e.ev === 'listen' || e.ev === 'share' || e.ev === 'save') {
              const p = postTitle(e.path);
              events.push({ t: e.t, type: e.ev, label: p?.label ?? e.path, href: CLEAN_PATH.test(e.path) ? p?.href ?? e.path : undefined });
            } else if (e.ev.startsWith('follow')) {
              const [, dest, where] = e.ev.split(':');
              follows.push(dest ?? 'out');
              events.push({ t: e.t, type: 'follow', label: `followed ${dest ?? 'out'}${where ? ` (${where})` : ''}` });
            } else if (e.ev.startsWith('pick')) {
              // A search result (ranked) or an Ask citation was opened.
              const rank = Number(e.ev.split(':')[1]);
              events.push({
                t: e.t, type: 'pick',
                label: e.path === '/ask'
                  ? 'opened a cited text'
                  : rank > 0 ? `opened result #${rank}` : 'opened a result',
              });
            } else if (e.ev.startsWith('time')) {
              // A running total per text: keep the largest seen.
              const [, sec, dep] = e.ev.split(':');
              const secs = Number(sec), depth = Number(dep);
              if (Number.isFinite(secs)) {
                const prev = times[e.path];
                times[e.path] = { secs: Math.max(prev?.secs ?? 0, secs), depth: Math.max(prev?.depth ?? 0, Number.isFinite(depth) ? depth : 0) };
              }
            } else if (e.ev.startsWith('stay')) {
              const secs = Number(e.ev.split(':')[1]);
              if (Number.isFinite(secs)) events.push({ t: e.t, type: 'stay', label: `${secs}s on the results`, n: secs });
            } else if (e.ev === 'new') {
              firstVisit = true;
            } else if (e.ev.startsWith('return:')) {
              const gap = Number(e.ev.split(':')[1]);
              if (Number.isFinite(gap)) returnGap = gap;
            }
            continue;
          }
          pages += 1;
          if (e.path.startsWith('/post/')) postPaths.add(e.path);
          const p = postTitle(e.path);
          events.push({
            t: e.t, type: 'page',
            label: e.path === '/ask/shared' ? 'Shared answer' : p?.label ?? e.path,
            href: e.path !== '/ask/shared' && CLEAN_PATH.test(e.path) ? (p?.href ?? e.path) : undefined,
          });
        } else if (r.s) {
          if (r.s.mine) mine = true;
          nSearches += 1;
          const term = watchTerm(r.s.q);
          if (term) terms.add(term);
          events.push({ t: r.s.t, type: 'search', label: r.s.q, mode: r.s.mode ?? 'keyword', n: r.s.n });
        } else if (r.b) {
          if (r.b.mine) mine = true;
          nBegins += 1;
          events.push({
            t: r.b.t, type: 'begin',
            label: r.b.text ? `“${r.b.text}”` : r.b.interests.length ? r.b.interests.join(', ') : 'reading path',
            href: `/begin/p/${r.b.id}`,
          });
        }
      }
      if (events.length === 0) return;

      const start = events[0].t;
      const end = events[events.length - 1].t;
      const mins = Math.round((end - start) / 60_000);
      const texts = readPaths.size > 0 ? readPaths.size : postPaths.size;
      // Volume, or speed: eight-plus pages at under ten seconds apiece is
      // not a person reading.
      const crawler =
        (pages > 60 && nSearches === 0) || pages > 300 || (pages >= 8 && end - start < pages * 10_000);

      const ai = aiReferrer(ref) ?? undefined;

      const badges: string[] = [];
      if (mine) badges.push('you');
      if (crawler) badges.push('likely crawler');
      if (ai) badges.push(`via AI · ${ai}`);
      if (firstVisit) badges.push('first visit');
      if (returnGap !== null) badges.push(`returning · ${returnGap}d`);
      if (device === 'm') badges.push('phone');
      if (nBegins > 0) badges.push('generated path');
      if (mins >= 20 && events.length >= 8) badges.push('deep session');
      for (const term of terms) badges.push(`looked up: ${term}`);
      for (const dest of new Set(follows)) badges.push(`followed ${dest}`);

      let score =
        nSearches * 3 + texts * 4 + pages * 0.5 + Math.min(mins, 180) / 10 +
        terms.size * 12 + follows.length * 8 + nBegins * 15 + (ai ? 10 : 0);
      if (crawler) score -= 40;
      if (mine) score -= 25;

      out.push({
        id: episodes.length > 1 ? `${sid}-${epIdx + 1}` : sid,
        sid, kind: 'live', start, end, mins, mine, crawler, ref, ai, device, human: sidHuman || undefined,
        campaign: ep.find(r => r.a?.campaign)?.a?.campaign,
        pages, texts, searches: nSearches, badges, score,
        events: events.slice(0, 120), eventsTotal: events.length,
        ...(Object.keys(times).length ? { times } : {}),
      });
    });
  }
  return out;
}

// Pre-sid history: the search log is the only timestamped store, so old
// sessions are reconstructed the way the owner's analysis always did it —
// bursts split on 10-minute gaps. Searches only; no page trail exists.
function buildLegacySessions(searches: RawSearch[]): SessionView[] {
  const noSid = searches.filter((s) => !s.sid).sort((a, b) => a.t - b.t);
  const bursts: RawSearch[][] = [];
  let cur: RawSearch[] = [];
  for (const e of noSid) {
    if (cur.length && e.t - cur[cur.length - 1].t > 600_000) {
      bursts.push(cur);
      cur = [];
    }
    cur.push(e);
  }
  if (cur.length) bursts.push(cur);

  const out: SessionView[] = [];
  for (const b of bursts) {
    const terms = new Set<string>();
    for (const s of b) {
      const term = watchTerm(s.q);
      if (term) terms.add(term);
    }
    if (b.length < 2 && terms.size === 0) continue; // singles with nothing notable
    const start = b[0].t;
    const end = b[b.length - 1].t;
    const mins = Math.round((end - start) / 60_000);
    const mine = b.some((e) => e.mine);
    const badges: string[] = ['pre-ID era'];
    if (mine) badges.push('you');
    if (mins >= 20 && b.length >= 6) badges.push('deep session');
    for (const term of terms) badges.push(`looked up: ${term}`);
    let score = b.length * 3 + Math.min(mins, 180) / 10 + terms.size * 12 - 5;
    if (mine) score -= 25;
    out.push({
      id: `legacy-${start}`, kind: 'legacy', start, end, mins, mine, crawler: false,
      pages: 0, texts: 0, searches: b.length, badges, score,
      events: b.slice(0, 120).map((s) => ({ t: s.t, type: 'search' as const, label: s.q, mode: s.mode ?? 'keyword' })),
      eventsTotal: b.length,
    });
  }
  return out;
}

function parseSearchLog(raw: unknown): RawSearch[] {
  return parseRows((raw as unknown[]) ?? [])
    .filter((e) => (!e.agent || e.mine === true) && typeof e.q === 'string' && typeof e.t === 'number')
    .map((e) => ({
      q: e.q as string,
      mode: typeof e.mode === 'string' ? e.mode : 'keyword',
      mine: e.mine === true,
      n: typeof e.n === 'number' ? e.n : undefined,
      sid: typeof e.sid === 'string' ? e.sid : undefined,
      t: e.t as number,
    })) as RawSearch[];
}

function parseActivityLog(raw: unknown): RawActivity[] {
  return parseRows((raw as unknown[]) ?? [])
    .filter((e) => typeof e.sid === 'string' && typeof e.path === 'string' && typeof e.t === 'number')
    .map((e) => ({
      sid: e.sid as string,
      path: activityPath(e.path as string),
      ...timingFor(actionFor(e.ev), e),
      campaign: typeof e.campaign === "string" ? e.campaign : undefined,
      mine: e.mine === true,
      ref: typeof e.ref === 'string' ? e.ref : undefined,
      ev: typeof e.ev === 'string' ? e.ev : undefined,
      d: typeof e.d === 'string' ? e.d : undefined,
      l: typeof e.l === 'string' ? e.l : undefined,
      h: e.h === 1 || e.h === true || undefined,
      t: e.t as number,
    })) as RawActivity[];
}

function parseBeginLog(raw: unknown): BeginHit[] {
  return parseRows((raw as unknown[]) ?? [])
    .filter((e) => typeof e.id === 'string' && typeof e.t === 'number')
    .map((e) => ({
      id: e.id as string,
      interests: Array.isArray(e.interests)
        ? (e.interests as unknown[]).filter((x): x is string => typeof x === 'string')
        : [],
      text: typeof e.text === 'string' ? e.text : undefined,
      n: typeof e.n === 'number' ? e.n : 0,
      fb: e.fb === true,
      mine: e.mine === true,
      sid: typeof e.sid === 'string' ? e.sid : undefined,
      t: e.t as number,
    })) as BeginHit[];
}

/**
 * Chart markers the corpus supplies by itself: an essay published inside the
 * charts' window is an event worth seeing on the lines. Archived threads
 * (X, Reddit) arrive in batches and would only be noise.
 */
export function recentPostNotes(sinceDays = 90): { day: string; label: string }[] {
  const cutoff = Date.now() - sinceDays * 86_400_000;
  const out: { day: string; label: string }[] = [];
  for (const p of getPublicPosts()) {
    if (!p.date || p.source === 'twitter' || p.source === 'reddit') continue;
    const t = Date.parse(p.date);
    if (!Number.isFinite(t) || t < cutoff || t > Date.now()) continue;
    out.push({ day: new Date(t).toISOString().slice(0, 10), label: `New: ${p.title}` });
  }
  return out;
}

// ── One text, in depth ───────────────────────────────────────────────────
// Everything the console knows about a single post, for
// /analytics/post/<slug>: its daily views and reads, how far down readers
// get, who sends them, what they searched just before, and what they open
// next. Series come from the durable day-hashes (90 days); the relational
// parts (sources, searches, next texts, recent visits) from the retained
// trail window, readers only.

export const DEPTH_STEPS = [0, 25, 50, 75, 100];
export const DWELL_LABELS = ['under 30s', '30–90s', '90s–5 min', '5 min+'];

export type PostData = {
  slug: string;
  title: string;
  source: string;
  allTime: number;
  series: { day: string; views: number; reads: number }[]; // oldest first
  views7: number;
  viewsPrev7: number;
  views30: number;
  reads30: number;
  depthN: number;
  reach: number[]; // sessions reaching ≥ each DEPTH_STEPS level
  dwell: number[]; // sessions per DWELL_LABELS bucket
  sources: { name: string; n: number }[];
  searches: { q: string; n: number }[];
  next: (Ref & { n: number })[];
  follows: number;
  visits: { id: string; start: number; mins: number; read: boolean; via?: string }[];
};

export async function fetchPostData(slug: string): Promise<PostData | null> {
  const post = getPostBySlug(slug);
  const kv = getKV();
  if (!post || !kv) return null;

  const DAYS = 90;
  const path = `/post/${slug}`;
  const dayKeys = Array.from({ length: DAYS }, (_, i) => utcDay(i));
  const cellFields = DEPTH_STEPS.flatMap((d) => [0, 1, 2, 3].map((t) => `${slug}|${d}.${t}`));

  const pipe = kv.pipeline();
  for (const d of dayKeys) {
    pipe.hmget(`activity:day:${d}`, `p:${path}`, `pm:${path}`, `r:${path}`, `rm:${path}`, `h:${path}`);
    pipe.hmget(`depth:${d}`, ...cellFields);
  }
  pipe.zscore('views:counts', slug);
  pipe.lrange('search:log', 0, 4999);
  pipe.lrange('activity:log', 0, 19999);
  pipe.lrange('begin:log', 0, 1999);

  let res: unknown[];
  try {
    res = await pipe.exec();
  } catch {
    return null;
  }

  const series: PostData['series'] = [];
  const reach = DEPTH_STEPS.map(() => 0);
  const dwell = [0, 0, 0, 0];
  let depthN = 0;
  const cellTotals = new Map<string, number>();
  for (let i = 0; i < DAYS; i++) {
    const act = (res[i * 2] as Record<string, unknown> | null) ?? {};
    series.push({
      day: dayKeys[i],
      // People from the first full day of human detection; page loads before.
      views: dayKeys[i] >= HUMAN_DAY ? num(act[`h:${path}`]) : Math.max(0, num(act[`p:${path}`]) - num(act[`pm:${path}`])),
      reads: Math.max(0, num(act[`r:${path}`]) - num(act[`rm:${path}`])),
    });
    const cells = (res[i * 2 + 1] as Record<string, unknown> | null) ?? {};
    for (const f of cellFields) cellTotals.set(f, (cellTotals.get(f) ?? 0) + num(cells[f]));
  }
  for (const [field, raw] of cellTotals) {
    const n = Math.max(0, raw);
    if (n === 0) continue;
    const [d, t] = field.slice(field.lastIndexOf('|') + 1).split('.').map(Number);
    depthN += n;
    DEPTH_STEPS.forEach((step, k) => {
      if (d >= step) reach[k] += n;
    });
    dwell[t] += n;
  }
  // series is still newest-first here; it is reversed (copied) for the return.
  const sumViews = (from: number, to: number) => series.slice(from, to).reduce((a, r) => a + r.views, 0);
  const views7 = sumViews(0, 7);
  const viewsPrev7 = sumViews(7, 14);
  const views30 = sumViews(0, 30);
  const reads30 = series.slice(0, 30).reduce((a, r) => a + r.reads, 0);

  const base = DAYS * 2;
  const sessions = readerSessions(
    buildSessions(parseActivityLog(res[base + 2]), parseSearchLog(res[base + 1]), parseBeginLog(res[base + 3])),
  );
  const srcCounts = new Map<string, number>();
  const searchCounts = new Map<string, { q: string; n: number }>();
  const nextCounts = new Map<string, Ref & { n: number }>();
  const visits: PostData['visits'] = [];
  for (const s of sessions) {
    const ev = s.events;
    const first = ev.findIndex((e) => e.href === path && (e.type === 'page' || e.type === 'read'));
    if (first < 0) continue;
    visits.push({
      id: s.id, start: s.start, mins: s.mins,
      read: ev.some((e) => e.type === 'read' && e.href === path),
      via: s.ref ? sourceName(s.ref) : undefined,
    });
    // Arrived straight onto this text from outside?
    if (s.ref && ev.findIndex((e) => e.type === 'page') === first) {
      const name = sourceName(s.ref);
      srcCounts.set(name, (srcCounts.get(name) ?? 0) + 1);
    }
    // The search that led here: the nearest one in the three moves before.
    for (let j = first - 1; j >= Math.max(0, first - 3); j--) {
      if (ev[j].type !== 'search') continue;
      const key = ev[j].label.toLowerCase().trim();
      const row = searchCounts.get(key) ?? { q: ev[j].label, n: 0 };
      row.n += 1;
      searchCounts.set(key, row);
      break;
    }
    // The next text opened after this one.
    let last = first;
    ev.forEach((e, j) => {
      if (e.href === path) last = j;
    });
    const nxt = ev.slice(last + 1).find((e) => e.type === 'page' && e.href?.startsWith('/post/') && e.href !== path);
    if (nxt) {
      const key = nxt.href ?? nxt.label;
      const row = nextCounts.get(key) ?? { label: nxt.label, href: nxt.href, n: 0 };
      row.n += 1;
      nextCounts.set(key, row);
    }
  }
  const follows = parseActivityLog(res[base + 2]).filter(
    (a) => !a.mine && a.path === path && a.ev?.startsWith('follow'),
  ).length;
  const top = <T extends { n: number }>(m: Map<string, T>, cap: number) =>
    [...m.values()].sort((a, b) => b.n - a.n).slice(0, cap);

  return {
    slug,
    title: post.title,
    source: SOURCE_LABEL[post.source] ?? post.source,
    allTime: num(res[base]),
    // Per-path day counts began with the site's own instrumentation.
    series: [...series].reverse().filter((r) => r.day >= '2026-10-29'),
    views7,
    viewsPrev7,
    views30,
    reads30,
    depthN,
    reach,
    dwell,
    sources: [...srcCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, n]) => ({ name, n })),
    searches: top(searchCounts, 10),
    next: top(nextCounts, 8),
    follows,
    visits: visits.sort((a, b) => b.start - a.start).slice(0, 12),
  };
}

// The console is several pages over one dataset, and building it means
// pulling ~25k raw log rows from the store. A warm instance keeps the result:
// fresh for 5 minutes; after that the stale copy is served at once while a
// rebuild runs behind it (up to an hour old — then it waits). Concurrent
// requests share one in-flight build instead of each starting their own.
let memo: { at: number; data: StudyData } | null = null;
let inflight: Promise<StudyData | null> | null = null;
const FRESH_MS = 5 * 60_000;
const STALE_MS = 60 * 60_000;

function rebuild(): Promise<StudyData | null> {
  inflight ??= loadStudyData()
    .then((data) => {
      if (data) memo = { at: Date.now(), data };
      return data;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export async function fetchStudyData(): Promise<StudyData | null> {
  const age = memo ? Date.now() - memo.at : Infinity;
  if (memo && age < FRESH_MS) return memo.data;
  if (memo && age < STALE_MS) {
    try {
      after(() => rebuild().catch(() => {}));
    } catch {
      void rebuild().catch(() => {});
    }
    return memo.data;
  }
  return rebuild();
}

async function loadStudyData(): Promise<StudyData | null> {
  const kv = getKV();
  if (!kv) return null;

  // 90 day rows so the trends panel can show month-over-month; the tiles and
  // the day table slice the newest 30.
  const DAYS = 90;
  const dayKeys = Array.from({ length: DAYS }, (_, i) => utcDay(i));

  // Pipeline A: fixed-order per-day reads (STRIDE commands per day).
  const STRIDE = 6;
  const pa = kv.pipeline();
  for (const d of dayKeys) {
    pa.hgetall(`convert:${d}`);
    pa.hgetall(`activity:day:${d}`);
    pa.hgetall(`search:day:${d}`);
    pa.pfcount(`activity:uniq:${d}`);
    pa.pfcount(`activity:humans:${d}`);
    pa.hgetall(`summary:day:${d}`); // saved reader summary (see daySummaries)
  }

  // Pipeline B: everything else. The month key is anchored to day 1 —
  // setUTCMonth on a day-of-month the target month lacks (e.g. Oct 31 → Sep)
  // rolls forward and would silently double-count the current month.
  const monthKey = (off: number) => {
    const now = new Date();
    const dt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + off, 1));
    return `views:counts:${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
  };
  const pb = kv.pipeline();
  pb.zrange('search:terms', 0, 59, { rev: true, withScores: true });
  pb.get('search:total');
  pb.get('views:total');
  pb.zrange('views:counts', 0, 24, { rev: true, withScores: true });
  pb.zrange(monthKey(0), 0, 49, { rev: true, withScores: true });
  pb.zrange(monthKey(-1), 0, 49, { rev: true, withScores: true });
  pb.lrange('search:log', 0, 4999);
  pb.lrange('activity:log', 0, 19999);
  pb.lrange('begin:log', 0, 1999);
  pb.lrange('ask:log', 0, 149);

  // Pipeline C: the newer day-hashes (AI crawlers, read depth: 30 days;
  // 404s: 14). Optional — a failure here must not take the console down.
  const WIN = 30;
  const FOF_DAYS = 14;
  const pc = kv.pipeline();
  for (let i = 0; i < WIN; i++) {
    pc.hgetall(`crawler:day:${dayKeys[i]}`);
    pc.hgetall(`depth:${dayKeys[i]}`);
  }
  for (let i = 0; i < FOF_DAYS; i++) pc.hgetall(`fof:${dayKeys[i]}`);

  const mcpOffset = WIN * 2 + FOF_DAYS;
  for (const day of dayKeys.slice(0, WIN)) pc.hgetall('mcp:day:' + day);

  const t0 = Date.now();
  let ra: unknown[];
  let rb: unknown[];
  let rc: unknown[];
  try {
    [ra, rb, rc] = await Promise.all([pa.exec(), pb.exec(), pc.exec().catch(() => [] as unknown[])]);
  } catch {
    return null;
  }

  const tFetch = Date.now();
  // --- raw logs ---
  const searchLog = parseSearchLog(rb[6]);
  const activityLog = parseActivityLog(rb[7]);
  const beginPaths = parseBeginLog(rb[8]);
  const askAnswers = parseRows((rb[9] as unknown[]) ?? [])
    .filter((e) => typeof e.q === 'string' && typeof e.a === 'string' && typeof e.t === 'number')
    .map((e) => ({
      q: e.q as string,
      a: e.a as string,
      aLen: typeof e.aLen === 'number' ? e.aLen : undefined,
      cut: e.cut === true || undefined,
      concept: typeof e.concept === 'string' ? e.concept : undefined,
      fresh: e.fresh === true || undefined,
      t: e.t as number,
    })) as AskHit[];

  // Engaged visits — the pre-"human" way of telling people from tabs: a
  // non-owner session that came from somewhere (a referrer), opened more
  // than one page, or did something (read, followed, picked a result). The
  // automatic new/return/human stamps are not activity: every fresh browser
  // sends "new" on load, bots included.
  const dayOf = (t: number) => new Date(t).toISOString().slice(0, 10);
  const META_EV = /^(new|return|human)/;
  const engagedCutoff = Date.now() - 7 * 86_400_000;
  const sidWeek = new Map<string, { n: number; hit: boolean }>();
  const sidDay = new Map<string, Map<string, { n: number; hit: boolean }>>();
  let oldestLogDay = dayKeys[0];
  for (const a of activityLog) {
    const d = dayOf(a.t);
    if (d < oldestLogDay) oldestLogDay = d;
    if (a.mine || (a.ev && META_EV.test(a.ev))) continue;
    const bump = (row: { n: number; hit: boolean }) => {
      row.n += 1;
      if (a.ref || a.ev) row.hit = true;
      return row;
    };
    let m = sidDay.get(d);
    if (!m) {
      m = new Map();
      sidDay.set(d, m);
    }
    m.set(a.sid, bump(m.get(a.sid) ?? { n: 0, hit: false }));
    if (a.t >= engagedCutoff) sidWeek.set(a.sid, bump(sidWeek.get(a.sid) ?? { n: 0, hit: false }));
  }
  const countEngaged = (m: Map<string, { n: number; hit: boolean }>) => {
    let c = 0;
    for (const row of m.values()) if (row.n >= 2 || row.hit) c += 1;
    return c;
  };
  const engaged7 = countEngaged(sidWeek);
  const engagedByDay = new Map<string, number>();
  for (const [d, m] of sidDay) engagedByDay.set(d, countEngaged(m));

  // Searches-per-day fallback before search:day existed, computed from the
  // retained raw log.
  const logByDay = new Map<string, { n: number; mine: number }>();
  // Scripted bursts: one client firing searches from many fresh tabs at once
  // (2026-12-02: 171 searches, 171 "searchers", all in the same minute). No
  // reader does that, so any minute with 8+ different searchers is left out
  // of the reader counts and the day lists.
  const minuteSids = new Map<number, Set<string>>();
  for (const s of searchLog) {
    if (s.mine) continue;
    const m = Math.floor(s.t / 60_000);
    const set = minuteSids.get(m) ?? new Set<string>();
    set.add(s.sid ?? `t${s.t}`);
    minuteSids.set(m, set);
  }
  const burstMinutes = new Set([...minuteSids].filter(([, v]) => v.size >= 8).map(([m]) => m));
  // The same script, slower (2026-12-02 2:12–2:20 PM: 38 searches, 38 tabs;
  // 2026-11-24: 14 and 14): each search from a tab that never searched again
  // and never showed a real tap, key or mouse move, with 6+ others like it
  // inside 10 minutes. A reader's fresh-tab search almost never has company.
  const humanSids = new Set<string>();
  for (const a of activityLog) if (a.h || a.ev === 'human') humanSids.add(a.sid);
  const perSid = new Map<string, number>();
  for (const s of searchLog) if (s.sid) perSid.set(s.sid, (perSid.get(s.sid) ?? 0) + 1);
  const lone = searchLog
    .filter((s) => !s.mine && s.sid && perSid.get(s.sid) === 1 && !humanSids.has(s.sid))
    .sort((a, b) => a.t - b.t);
  const loneBurst = new Set<RawSearch>();
  const WIN_MS = 10 * 60_000;
  for (let i = 0, j = 0; i < lone.length; i++) {
    while (lone[i].t - lone[j].t > WIN_MS) j++;
    if (i - j + 1 >= 7) for (let k = j; k <= i; k++) loneBurst.add(lone[k]);
  }
  const isBurst = (s: RawSearch) => !s.mine && (burstMinutes.has(Math.floor(s.t / 60_000)) || loneBurst.has(s));
  const burstByDay = new Map<string, number>();
  for (const s of searchLog) {
    if (!isBurst(s)) continue;
    const d = new Date(s.t).toISOString().slice(0, 10);
    burstByDay.set(d, (burstByDay.get(d) ?? 0) + 1);
  }
  for (const s of searchLog) {
    const d = new Date(s.t).toISOString().slice(0, 10);
    const row = logByDay.get(d) ?? { n: 0, mine: 0 };
    row.n += 1;
    if (s.mine) row.mine += 1;
    logByDay.set(d, row);
  }

  // --- daily table ---
  const engagedToStore: [string, number][] = [];
  const days: DayRow[] = dayKeys.map((day, i) => {
    const conv = (ra[i * STRIDE] as Record<string, unknown> | null) ?? {};
    const act = (ra[i * STRIDE + 1] as Record<string, unknown> | null) ?? {};
    const sday = (ra[i * STRIDE + 2] as Record<string, unknown> | null) ?? {};
    const uniq = num(ra[i * STRIDE + 3]);
    const humans = num(ra[i * STRIDE + 4]);
    const hasActivity = Object.keys(act).length > 0;
    const fromLog = logByDay.get(day);
    // The engaged estimate is kept in the day hash once the day is complete,
    // so it survives the raw log rolling over; the log's own oldest day is
    // partial and is left unknown rather than under-reported.
    const engaged =
      act.engaged !== undefined
        ? num(act.engaged)
        : day > oldestLogDay
          ? engagedByDay.get(day) ?? (hasActivity ? 0 : null)
          : null;
    if (i > 0 && act.engaged === undefined && engaged !== null && hasActivity) {
      engagedToStore.push([day, engaged]);
    }
    return {
      day,
      views: hasActivity ? num(act.views) : null,
      viewsMine: num(act['views:mine']),
      uniq: hasActivity ? uniq : null,
      // Human sessions from the first complete day of detection. A day that
      // shows none while visits were plainly engaged means the signal didn't
      // arrive (a capture fault), so the estimate stands in rather than a
      // false zero.
      activeTabs: hasActivity && day >= HUMAN_DAY && (humans > 0 || !engaged) ? humans : null,
      readers: !hasActivity ? null : day >= HUMAN_DAY && humans > 0 ? humans : engaged,
      // max() rather than prefer-aggregate: on the deploy day the aggregate
      // only counts post-deploy searches while the retained log has the
      // whole day; the two sources count the same events, never summed.
      searches: Math.max(0, Math.max(num(sday.n), fromLog?.n ?? 0) - (burstByDay.get(day) ?? 0)),
      searchesMine: Math.max(num(sday.mine), fromLog?.mine ?? 0),
      opens: num(conv.open),
      reads: num(conv.read),
      readsMine: num(conv['read:mine']),
      follows: num(conv.follow),
      listens: num(act['ev:listen']),
      shares: num(act['ev:share']),
      returns: Math.max(0, num(conv.return) - num(conv['return:mine'])),
    };
  });
  const activitySince = [...days].reverse().find((d) => d.views !== null)?.day ?? dayKeys[0];
  if (engagedToStore.length > 0) {
    try {
      const pe = kv.pipeline();
      for (const [day, v] of engagedToStore) pe.hsetnx(`activity:day:${day}`, 'engaged', v);
      await pe.exec();
    } catch {
      /* the estimate is recomputed next time */
    }
  }

  // --- weekly search history (full retained log) ---
  const weekOf = (t: number) => {
    const d = new Date(t);
    const dow = (d.getUTCDay() + 6) % 7; // Monday = 0
    return new Date(t - dow * 86_400_000).toISOString().slice(0, 10);
  };
  const weekly = new Map<string, { n: number; mine: number }>();
  for (const s of searchLog) {
    const w = weekOf(s.t);
    const row = weekly.get(w) ?? { n: 0, mine: 0 };
    row.n += 1;
    if (s.mine) row.mine += 1;
    weekly.set(w, row);
  }
  const weeklySearches = [...weekly.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([week, v]) => ({ week, n: v.n, mine: v.mine }));

  // --- terms ---
  const toTerms = (raw: unknown): TermRow[] => {
    const arr = (raw as (string | number)[]) ?? [];
    const out: TermRow[] = [];
    for (let i = 0; i < arr.length; i += 2) {
      const q = String(arr[i]);
      const n = num(arr[i + 1]);
      if (/^__.*__$/.test(q) || q.length < 2) continue;
      out.push({ q, n });
    }
    return out;
  };
  const termsAll = toTerms(rb[0]).slice(0, 40);

  const peopleHits: PeopleHit[] = [];
  for (const s of searchLog) {
    const term = watchTerm(s.q);
    if (!term) continue;
    peopleHits.push({ q: s.q, t: s.t, mine: s.mine, sid: s.sid, term });
    if (peopleHits.length >= 80) break;
  }

  // Readers' searches, grouped by ET day — the owner reads this console in ET,
  // so "yesterday" should mean his yesterday, not UTC's. His own searches are
  // left out entirely (they're noise in "what are readers looking for").
  // What each search led to, from the same tab's trail: a text finished
  // within two hours ("read"), else a text or concept page opened within ten
  // minutes ("opened").
  const trailBySid = new Map<string, { t: number; read: boolean }[]>();
  for (const a of activityLog) {
    if (a.mine) continue;
    const read = a.ev === 'read';
    const opened = !a.ev && /^\/(post|concepts|glossary|begin\/p)\//.test(a.path);
    const picked = a.ev === 'ux:preview' || a.ev?.startsWith('pick');
    if (!read && !opened && !picked) continue;
    (trailBySid.get(a.sid) ?? trailBySid.set(a.sid, []).get(a.sid)!).push({ t: a.t, read });
  }
  const outcomeOf = (s: RawSearch): 'read' | 'opened' | undefined => {
    const trail = s.sid ? trailBySid.get(s.sid) : undefined;
    if (!trail) return undefined;
    let out: 'read' | 'opened' | undefined;
    for (const x of trail) {
      const dt = x.t - s.t;
      if (dt <= 0) continue;
      if (x.read && dt <= 2 * 3_600_000) return 'read';
      if (!x.read && dt <= 10 * 60_000) out = 'opened';
    }
    return out;
  };
  const etDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }); // YYYY-MM-DD
  const byDay = new Map<string, SearchDay>();
  const sidsByDay = new Map<string, Set<string>>();
  for (const s of searchLog) {
    if (s.mine || isBurst(s)) continue;
    const day = etDay.format(s.t);
    let row = byDay.get(day);
    if (!row) {
      if (byDay.size >= 14) continue; // newest-first log → first 14 distinct days
      row = { day, n: 0, nAsk: 0, sids: 0, nOpened: 0, nRead: 0, items: [] };
      byDay.set(day, row);
      sidsByDay.set(day, new Set());
    }
    row.n += 1;
    if (s.mode === 'ask') row.nAsk += 1;
    if (s.sid) sidsByDay.get(day)?.add(s.sid);
    const out = outcomeOf(s);
    if (out === 'read') row.nRead += 1;
    if (out) row.nOpened += 1;
    if (row.items.length < 120) row.items.push(out ? { ...s, out } : s);
  }
  const searchDays = [...byDay.values()];
  for (const d of searchDays) {
    d.sids = sidsByDay.get(d.day)?.size ?? 0;
    d.items.reverse(); // chronological within the day
  }

  // The last texts actually read, newest first — read = ≥50% depth and ≥90s.
  const recentReads: ReadHit[] = [];
  for (const a of activityLog) {
    if (a.ev !== 'read' || a.mine) continue;
    const p = postTitle(a.path);
    recentReads.push({
      title: p?.label ?? a.path,
      href: CLEAN_PATH.test(a.path) ? p?.href ?? a.path : undefined,
      t: a.t,
      sid: a.sid,
    });
    if (recentReads.length >= 60) break;
  }

  // --- top content ---
  const toTop = (raw: unknown, cap: number): TopPost[] => {
    const arr = (raw as (string | number)[]) ?? [];
    const out: TopPost[] = [];
    for (let i = 0; i < arr.length && out.length < cap; i += 2) {
      const slug = String(arr[i]);
      const post = getPostBySlug(slug);
      if (!post) continue;
      out.push({ slug, title: post.title, source: SOURCE_LABEL[post.source] ?? post.source, n: num(arr[i + 1]) });
    }
    return out;
  };
  const merged = new Map<string, number>();
  for (const raw of [rb[4], rb[5]]) {
    const arr = (raw as (string | number)[]) ?? [];
    for (let i = 0; i < arr.length; i += 2) {
      merged.set(String(arr[i]), (merged.get(String(arr[i])) ?? 0) + num(arr[i + 1]));
    }
  }
  const topRecent: TopPost[] = [...merged.entries()]
    .sort((a, b) => b[1] - a[1])
    .flatMap(([slug, n]) => {
      const post = getPostBySlug(slug);
      return post ? [{ slug, title: post.title, source: SOURCE_LABEL[post.source] ?? post.source, n }] : [];
    })
    .slice(0, 15);
  const topAll = toTop(rb[3], 15);

  // --- sessions ---
  const tSess0 = Date.now();
  const live = buildSessions(activityLog, searchLog.filter((s) => !isBurst(s)), beginPaths);
  const legacy = buildLegacySessions(searchLog);
  const allSessions = [...live, ...legacy];
  const sessions = [...allSessions].sort((a, b) => b.score - a.score).slice(0, 150);
  const episodes: Record<string, { id: string; start: number; end: number }[]> = {};
  for (const s of live) {
    if (s.sid) (episodes[s.sid] ??= []).push({ id: s.id, start: s.start, end: s.end });
  }
  const tSess1 = Date.now();

  // --- what's working / what isn't -------------------------------------
  // From the durable day-hashes: who sends visits (ref:<host>) and which of
  // those were people (hr:<host>), human views per text (h:/post/<slug>),
  // device and language mix.
  const actDays = dayKeys.map((_, i) => (ra[i * STRIDE + 1] as Record<string, unknown> | null) ?? {});
  const refVisits = new Map<string, { v30: number; v7: number; ai: boolean }>();
  const aiDaily: number[] = [];
  const aiProducts = new Map<string, number>();
  const humanCur = new Map<string, number>();  // h:/post/<slug> — human views
  const humanPrev = new Map<string, number>();
  const humanArrivals = new Map<string, number>(); // hr:<host>, 30 days
  const devices = { m: 0, d: 0 };
  const langCounts = new Map<string, number>();
  for (let i = 0; i < WIN; i++) {
    let aiN = 0;
    for (const [field, raw] of Object.entries(actDays[i])) {
      const n = num(raw);
      if (field.startsWith('ref:')) {
        const host = field.slice(4);
        const name = sourceName(host);
        const row = refVisits.get(name) ?? { v30: 0, v7: 0, ai: false };
        row.v30 += n;
        if (i < 7) row.v7 += n;
        refVisits.set(name, row);
      } else if (i < 14 && field.startsWith('h:/post/')) {
        const slug = field.slice(8).replace(/\/$/, '');
        const m = i < 7 ? humanCur : humanPrev;
        m.set(slug, (m.get(slug) ?? 0) + n);
      } else if (field.startsWith('hr:')) {
        // Only a referral followed by input counts as an arriving reader.
        const product = aiReferrer(field.slice(3));
        if (product) {
          aiN += n;
          aiProducts.set(product, (aiProducts.get(product) ?? 0) + n);
        }
        const name = sourceName(field.slice(3));
        humanArrivals.set(name, (humanArrivals.get(name) ?? 0) + n);
      } else if (field === 'dev:m') devices.m += n;
      else if (field === 'dev:d') devices.d += n;
      else if (field.startsWith('lang:')) {
        langCounts.set(field.slice(5), (langCounts.get(field.slice(5)) ?? 0) + n);
      }
    }
    aiDaily.push(aiN);
  }
  const sumRange = (xs: number[], from: number, to: number) => xs.slice(from, to).reduce((a, b) => a + b, 0);
  const aiRef = {
    total7: sumRange(aiDaily, 0, 7),
    prev7: sumRange(aiDaily, 7, 14),
    total30: sumRange(aiDaily, 0, WIN),
    byProduct: [...aiProducts.entries()].sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name, n })),
  };
  // From the session episodes (the retained trail window, readers only).
  const readers = readerSessions(live);

  // Most-opened texts, counted in READERS: human views from the day hashes
  // once there are two weeks of them, and until then the reader sessions
  // that opened each text (so bot loads never rank a text).
  const DAY_MS = 86_400_000;
  const opensCur = new Map<string, number>();
  const opensPrev = new Map<string, number>();
  for (const s of readers) {
    const age = Date.now() - s.start;
    if (age > 14 * DAY_MS || (s.eventsTotal < 2 && !s.ref && !s.human)) continue;
    const seen = new Set<string>();
    for (const e of s.events) {
      if ((e.type === 'page' || e.type === 'read') && e.href?.startsWith('/post/')) seen.add(e.href.slice(6));
    }
    const m = age <= 7 * DAY_MS ? opensCur : opensPrev;
    for (const slug of seen) m.set(slug, (m.get(slug) ?? 0) + 1);
  }
  const humanHistory = [...humanPrev.values()].reduce((a, b) => a + b, 0) > 0;
  const [mvCur, mvPrev] = humanHistory ? [humanCur, humanPrev] : [opensCur, opensPrev];
  const movers: Mover[] = [...mvCur.entries()]
    .filter(([, c]) => c > 0)
    .sort((a, b) => b[1] - a[1])
    .flatMap(([slug, cur]) => {
      const post = getPostBySlug(slug);
      return post ? [{ slug, label: post.title, cur, prev: Math.max(0, mvPrev.get(slug) ?? 0) }] : [];
    })
    .slice(0, 8);
  // --- per-day reader summaries -----------------------------------------
  // The raw trail holds ~20k events (about three weeks), so anything worked
  // out from it alone would forget older days. Each complete day is worked
  // out here while the trail still holds it and saved once to
  // summary:day:<day>; older days are read back from there.
  const today = dayKeys[0];
  const fromTrail = new Map<string, DaySummary>();
  const blank = (day: string): DaySummary => ({ day, rv: 0, full: 0, m: 0, d: 0, langs: {}, srch: 0, opened: 0, read: 0, ret: 0, retAll: 0, retSrc: {}, saved: false });
  {
    const bySid = new Map<string, { day: string; t: number; d?: string; l?: string; human: boolean; pages: number; deep: boolean; ret: boolean; rsrc?: string }>();
    for (const a of activityLog) {
      if (a.mine) continue;
      // newest-first log → the last row seen for a sid is its earliest
      // A restored tab can return on several dates. Keep each day's
      // return and supporting activity on the day it happened.
      const key = a.sid + ':' + dayOf(a.t);
      const r = bySid.get(key) ?? { day: dayOf(a.t), t: a.t, human: false, pages: 0, deep: false, ret: false };
      if (a.t <= r.t) { r.t = a.t; r.day = dayOf(a.t); }
      if (a.d && !r.d) r.d = a.d;
      if (a.l && !r.l) r.l = a.l;
      if (a.h || a.ev === 'human') r.human = true;
      if (!a.ev) r.pages += 1;
      if (a.ev === 'read' || a.ev?.startsWith('pick')) r.deep = true;
      if (a.ev?.startsWith('return')) {
        r.ret = true;
        const slug = a.ev.split(':')[2];
        if (slug) r.rsrc = slug;
      }
      bySid.set(key, r);
    }
    const searched = new Set(searchLog.filter((x) => !x.mine && x.sid && !isBurst(x)).map((x) => x.sid + ':' + dayOf(x.t)));
    for (const [sid, r] of bySid) {
      if (r.ret) {
        const row = fromTrail.get(r.day) ?? blank(r.day);
        row.retAll += 1;
        fromTrail.set(r.day, row);
      }
      if (!r.human) continue;
      const row = fromTrail.get(r.day) ?? blank(r.day);
      row.rv += 1;
      if (r.ret) {
        row.ret += 1;
        const k = r.rsrc ?? 'before';
        row.retSrc[k] = (row.retSrc[k] ?? 0) + 1;
      }
      if (r.pages > 1 || r.deep || searched.has(sid)) row.full += 1;
      if (r.d === 'm') row.m += 1;
      else if (r.d === 'd') row.d += 1;
      if (r.l) row.langs[r.l] = (row.langs[r.l] ?? 0) + 1;
      fromTrail.set(r.day, row);
    }
    for (const x of searchLog) {
      if (x.mine || isBurst(x)) continue;
      const day = dayOf(x.t);
      if (day <= oldestLogDay) continue; // the trail can't say what it led to
      const row = fromTrail.get(day) ?? blank(day);
      row.srch += 1;
      const out = outcomeOf(x);
      if (out) row.opened += 1;
      if (out === 'read') row.read += 1;
      fromTrail.set(day, row);
    }
  }
  const daySummaries: DaySummary[] = [];
  const toSave: DaySummary[] = [];
  dayKeys.forEach((day, i) => {
    const stored = (ra[i * STRIDE + 5] as Record<string, unknown> | null) ?? {};
    const live = day > oldestLogDay ? fromTrail.get(day) ?? blank(day) : null;
    if (live) {
      daySummaries.push(live);
      if (day !== today && stored.v === undefined && (live.rv > 0 || live.srch > 0)) toSave.push(live);
    } else if (stored.v !== undefined) {
      const langsStored: Record<string, number> = {};
      const retSrcStored: Record<string, number> = {};
      for (const [k, v] of Object.entries(stored)) {
        if (k.startsWith('lang:')) langsStored[k.slice(5)] = num(v);
        else if (k.startsWith('rs:')) retSrcStored[k.slice(3)] = num(v);
      }
      daySummaries.push({
        day, rv: num(stored.rv), full: num(stored.full), m: num(stored.m), d: num(stored.d), langs: langsStored,
        srch: num(stored.srch), opened: num(stored.opened), read: num(stored.read), ret: num(stored.ret), retAll: num(stored.retAll), retSrc: retSrcStored, saved: true,
      });
    }
  });
  if (toSave.length > 0) {
    try {
      const ps = kv.pipeline();
      for (const r of toSave) {
        const key = `summary:day:${r.day}`;
        const fields: Record<string, number> = { v: 1, rv: r.rv, full: r.full, m: r.m, d: r.d, srch: r.srch, opened: r.opened, read: r.read, ret: r.ret, retAll: r.retAll };
        for (const [l, n] of Object.entries(r.langs)) fields[`lang:${l}`] = n;
        for (const [k, n] of Object.entries(r.retSrc)) fields[`rs:${k}`] = n;
        ps.hset(key, fields);
        ps.expire(key, 60 * 60 * 24 * 400);
      }
      await ps.exec();
    } catch {
      /* saved on a later load */
    }
  }

  // Returning readers per day: readers only where a summary exists.
  // Days the trail no longer holds and no summary was saved for only have the
  // bare pings (bots included), so they are left unknown rather than mixed in.
  const retByDay = new Map(daySummaries.map((r) => [r.day, r.ret]));
  for (const row of days) row.returns = retByDay.get(row.day) ?? null;

  // Device and language mix among readers, last 30 days.
  const readerMix = (() => {
    const win = daySummaries.filter((r) => r.day >= dayKeys[29]);
    const mix = { since: Date.now(), sessions: 0, m: 0, d: 0, langs: [] as { l: string; n: number }[] };
    const lc = new Map<string, number>();
    for (const r of win) {
      if (r.rv === 0) continue;
      mix.since = Math.min(mix.since, Date.parse(`${r.day}T00:00:00Z`));
      mix.sessions += r.rv;
      mix.m += r.m;
      mix.d += r.d;
      for (const [l, n] of Object.entries(r.langs)) lc.set(l, (lc.get(l) ?? 0) + n);
    }
    mix.langs = [...lc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([l, n]) => ({ l, n }));
    return mix;
  })();

  // Returning readers by the site that first sent them, 30 days — readers
  // only (a real tap, key or mouse move), from the day summaries. The bare
  // return pings (/api/convert) count every browser, bots that keep storage
  // included, and are shown beside it for scale.
  const slugName = (slug: string) =>
    slug === 'before' ? 'First visit before Dec 5' : slug === 'direct' ? 'Direct (no referrer)' : sourceName(slug.replace(/-/g, '.'));
  const retSrc = new Map<string, number>();
  let returns30 = 0;
  let returnPings30 = 0;
  for (const r of daySummaries) {
    if (r.day < dayKeys[29]) continue;
    returns30 += r.ret;
    for (const [k, n] of Object.entries(r.retSrc)) retSrc.set(slugName(k), (retSrc.get(slugName(k)) ?? 0) + n);
  }
  for (let i = 0; i < 30; i++) {
    const conv = (ra[i * STRIDE] as Record<string, unknown> | null) ?? {};
    returnPings30 += Math.max(0, num(conv.return) - num(conv['return:mine']));
  }
  const returnSources = [...retSrc.entries()].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([src, n]) => ({ src, n }));
  const langs = [...langCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([l, n]) => ({ l, n }));

  const quality = deriveSourceQuality(readers);
  const sources: SourceRow[] = [...new Set([...refVisits.keys(), ...quality.keys()])]
    .map((name) => {
      const v = refVisits.get(name);
      const q = quality.get(name);
      return {
        name,
        ai: isAiProduct(name),
        visits30: v?.v30 ?? 0,
        visits7: v?.v7 ?? 0,
        human30: humanArrivals.get(name) ?? 0,
        sessions: q?.sessions ?? 0,
        stayed: q?.stayed ?? 0,
        read: q?.read ?? 0,
      };
    })
    .sort((a, b) => b.visits30 - a.visits30 || b.sessions - a.sessions)
    .slice(0, 16);
  const landings = deriveLandings(readers);
  const coReads = deriveCoReads(readers);
  const beginFunnel = deriveBeginFunnel(readers);
  const searchOutcome = deriveSearchOutcomes(readers, Date.now() - 14 * 86_400_000);

  // Texts whose readers clicked through to follow (the trail event carries
  // the page the click happened on).
  const followCounts = new Map<string, number>();
  for (const a of activityLog) {
    if (a.mine || !a.ev?.startsWith('follow') || !a.path.startsWith('/post/')) continue;
    followCounts.set(a.path, (followCounts.get(a.path) ?? 0) + 1);
  }
  const followPosts = [...followCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([path, n]) => ({ ...(postTitle(path) ?? { label: path }), n }));

  // AI crawlers/agents (counted in src/proxy.ts), per family.
  const crawlerTotals = new Map<string, { d1: number; d7: number; d30: number }>();
  for (let i = 0; i < WIN; i++) {
    const h = (rc[i * 2] as Record<string, unknown> | null) ?? {};
    for (const [family, raw] of Object.entries(h)) {
      if (family === 'probe') continue;
      const row = crawlerTotals.get(family) ?? { d1: 0, d7: 0, d30: 0 };
      const n = num(raw);
      row.d30 += n;
      if (i < 7) row.d7 += n;
      if (i === 0) row.d1 += n;
      crawlerTotals.set(family, row);
    }
  }
  const families = [...crawlerTotals.keys()];
  let pathRows: unknown[] = [];
  if (families.length > 0) {
    try {
      const pp = kv.pipeline();
      for (const f of families) pp.zrange(`crawler:paths:${f}`, 0, 4, { rev: true, withScores: true });
      pathRows = await pp.exec();
    } catch {
      pathRows = [];
    }
  }
  const crawlers: CrawlerRow[] = families
    .map((family, i) => {
      const flat = (pathRows[i] as (string | number)[] | undefined) ?? [];
      const topPaths: (Ref & { n: number })[] = [];
      for (let j = 0; j < flat.length; j += 2) {
        const path = String(flat[j]);
        topPaths.push({ ...(postTitle(path) ?? { label: path, href: CLEAN_PATH.test(path) ? path : undefined }), n: num(flat[j + 1]) });
      }
      return { family, kind: aiAgentKind(family), ...crawlerTotals.get(family)!, topPaths };
    })
    .sort((a, b) => b.d30 - a.d30);

  // Scripts and pipelines on the machine endpoints (counted in src/proxy.ts).
  const machine: Machine = { rows: [], endpoints: {}, sources7: 0, sources30: 0, texts: [] };
  try {
    const pm = kv.pipeline();
    for (let i = 0; i < WIN; i++) pm.hgetall(`machine:day:${dayKeys[i]}`);
    pm.pfcount(...(dayKeys.slice(0, 7).map((d) => `machine:who:${d}`) as [string, ...string[]]));
    pm.pfcount(...(dayKeys.slice(0, WIN).map((d) => `machine:who:${d}`) as [string, ...string[]]));
    pm.zrange('machine:texts', 0, 9, { rev: true, withScores: true });
    const rm = await pm.exec();
    const byClient = new Map<string, MachineRow>();
    for (let i = 0; i < WIN; i++) {
      for (const [field, raw] of Object.entries((rm[i] as Record<string, unknown> | null) ?? {})) {
        const [endpoint, client] = field.split('|');
        if (!client) continue;
        const n = num(raw);
        const row = byClient.get(client) ?? { client, d1: 0, d7: 0, d30: 0, by: {} };
        row.d30 += n; if (i < 7) row.d7 += n; if (i === 0) row.d1 += n;
        row.by[endpoint] = (row.by[endpoint] ?? 0) + n;
        byClient.set(client, row);
        const e = (machine.endpoints[endpoint] ??= { d7: 0, d30: 0 });
        e.d30 += n; if (i < 7) e.d7 += n;
      }
    }
    machine.rows = [...byClient.values()].sort((a, b) => b.d30 - a.d30);
    machine.sources7 = num(rm[WIN]);
    machine.sources30 = num(rm[WIN + 1]);
    const flat = (rm[WIN + 2] as (string | number)[] | undefined) ?? [];
    for (let j = 0; j < flat.length; j += 2) {
      const slug = String(flat[j]);
      machine.texts.push({ ...(postTitle(`/post/${slug}`) ?? { label: slug }), n: num(flat[j + 1]) });
    }
  } catch {
    /* optional — the console renders without it */
  }

  // Read depth: each (reader session, text) sits in one "<slug>|<d>.<t>"
  // cell; sum the window, then read the funnel off the cells.
  const depthCells = new Map<string, Map<string, number>>();
  for (let i = 0; i < WIN; i++) {
    const h = (rc[i * 2 + 1] as Record<string, unknown> | null) ?? {};
    for (const [field, raw] of Object.entries(h)) {
      const bar = field.lastIndexOf('|');
      if (bar < 1) continue;
      const slug = field.slice(0, bar);
      if (slug === '__probe__') continue;
      const cells = depthCells.get(slug) ?? new Map<string, number>();
      cells.set(field.slice(bar + 1), (cells.get(field.slice(bar + 1)) ?? 0) + num(raw));
      depthCells.set(slug, cells);
    }
  }
  const completion = { n: 0, reach75: 0 };
  const depthPosts: DepthPost[] = [];
  for (const [slug, cells] of depthCells) {
    const row: DepthPost = { slug, title: getPostBySlug(slug)?.title ?? slug, n: 0, reach50: 0, reach75: 0, done: 0, lingered: 0 };
    for (const [cell, raw] of cells) {
      const n = Math.max(0, raw); // a count moved across midnight can dip one day negative
      const [d, t] = cell.split('.').map(Number);
      row.n += n;
      if (d >= 50) row.reach50 += n;
      if (d >= 75) row.reach75 += n;
      if (d >= 100) row.done += n;
      if (t >= 2) row.lingered += n;
    }
    if (row.n === 0) continue;
    completion.n += row.n;
    completion.reach75 += row.reach75;
    depthPosts.push(row);
  }
  depthPosts.sort((a, b) => b.n - a.n);

  // 404s people actually hit.
  const missCounts = new Map<string, number>();
  for (let i = 0; i < FOF_DAYS; i++) {
    const h = (rc[WIN * 2 + i] as Record<string, unknown> | null) ?? {};
    for (const [path, raw] of Object.entries(h)) {
      if (path === '/__probe__') continue;
      missCounts.set(path, (missCounts.get(path) ?? 0) + num(raw));
    }
  }
  const missing = [...missCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([path, n]) => ({ path, n }));

  // Ask answers that read like a shrug — unmet demand on the Ask side.
  const WEAK = /\b(i (don['’]t|do not) (have|know|see)|(could|can)(n['’]t| not) (find|locate)|no (direct |specific |explicit )?(information|mention|discussion|reference)|(isn['’]t|is not|aren['’]t|are not|not) (covered|discussed|addressed|mentioned) in|(archive|corpus|sources?|passages?|texts?) (do(es)?n['’]t|do(es)? not) (contain|cover|discuss|mention|address|include))\b/i;
  let weakAsks = 0;
  for (const h of askAnswers) {
    if (WEAK.test(h.a.slice(0, 600))) {
      h.weak = true;
      weakAsks += 1;
    }
  }

  console.log(
    `[analytics] build fetch=${tFetch - t0}ms pre-sessions=${tSess0 - tFetch}ms sessions=${tSess1 - tSess0}ms rest=${Date.now() - tSess1}ms` +
      ` rows: activity=${activityLog.length} search=${searchLog.length} sessions=${allSessions.length}`,
  );
  return {
    generatedAt: Date.now(),
    days,
    weeklySearches,
    searchTotal: num(rb[1]),
    viewTotal: num(rb[2]),
    termsAll,
    peopleHits,
    searchDays,
    recentReads,
    beginPaths: beginPaths.slice(0, 60),
    askAnswers: askAnswers.slice(0, 40),
    engaged7,
    topRecent,
    topAll,
    sessions,
    allSessions,
    trailStart: Math.max(
      activityLog.length >= 20000 ? activityLog.at(-1)!.t : 0,
      searchLog.length >= 5000 ? searchLog.at(-1)!.t : 0,
      HUMAN_EPOCH,
    ),
    activityDays: actDays.slice(0, 57).map((raw) => {
      const fields: Record<string, number> = {};
      for (const [field, value] of Object.entries(raw)) {
        if (field.startsWith('r:/post/')) {
          fields[field] = Math.max(0, num(value) - num(raw['rm:' + field.slice(2)]));
        } else if (field.startsWith('ev:ux:') || field.startsWith('h:/') || field.startsWith('step:') || field.startsWith('study:') || field.startsWith('quote:')) {
          fields[field] = num(value);
        }
      }
      return fields;
    }),
    episodes,
    activitySince,
    sources,
    aiRef,
    landings,
    coReads,
    beginFunnel,
    searchOutcome,
    followPosts,
    movers,
    access: summarizeAccess(dayKeys.slice(0, WIN), rc.slice(0, WIN * 2).filter((_, i) => i % 2 === 0), rc.slice(mcpOffset), aiDaily),
    crawlers,
    machine,
    depthPosts: depthPosts.slice(0, 60),
    completion,
    missing,
    devices,
    langs,
    readerMix,
    daySummaries,
    returnSources,
    returns30,
    returnPings30,
    returnsSince: [...daySummaries].reverse().find((r) => r.day >= dayKeys[29])?.day ?? dayKeys[29],
    weakAsks,
  };
}
