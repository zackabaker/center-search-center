import { queryShape } from '@/lib/query-shape';
import { openCors, preflight } from '@/lib/cors';
import { rateLimit, clientIp } from '@/lib/rate-limit';
import { semanticChunks, semanticAvailable } from '@/lib/semantic';
import { EMBED_DIM } from '@/lib/vecmath';
import { getPublicPosts } from '@/lib/parser';
import { lexicalPassages, queryBases, containsBases } from '@/lib/lexical-passages';
import { splitPostParagraphs } from '@/lib/post-paragraphs';

// ── Expand mode (Ask excerpts) ───────────────────────────────────────────────
// expand: true enriches each hit with its containing PARAGRAPH from the posts
// cache plus that paragraph's stable reader anchor (p-N) — the same
// splitPostParagraphs the reader renders with, so anchors land on the right
// block by construction.
let _paraCache: Map<string, string[]> | null = null;
function paragraphsFor(slug: string): string[] | undefined {
  if (!_paraCache) _paraCache = new Map();
  if (!_paraCache.has(slug)) {
    const post = getPublicPosts().find((p) => p.slug === slug);
    if (!post) return undefined;
    _paraCache.set(slug, splitPostParagraphs(post.content));
  }
  return _paraCache.get(slug);
}

// Dimmed in-situ context for the Ask excerpt cards: the real post text just
// before and after the excerpt, so the quote visibly sits inside its post.
const CTX_CHARS = 240;
function ctxTail(t: string | undefined): string | undefined {
  const s = t?.replace(/^#+\s*/, '').trim();
  if (!s) return undefined;
  if (s.length <= CTX_CHARS) return s;
  let cut = s.length - CTX_CHARS;
  const sp = s.indexOf(' ', cut);
  if (sp !== -1 && sp < s.length - 40) cut = sp + 1;
  return '…' + s.slice(cut).trim();
}
function ctxHead(t: string | undefined): string | undefined {
  const s = t?.replace(/^#+\s*/, '').trim();
  if (!s) return undefined;
  if (s.length <= CTX_CHARS) return s;
  let cut = s.lastIndexOf(' ', CTX_CHARS);
  if (cut < CTX_CHARS - 40) cut = CTX_CHARS;
  return s.slice(0, cut).trim() + '…';
}

// Locate the chunk's paragraph; return a readable excerpt (the whole paragraph,
// or a sentence-snapped window around the chunk when the paragraph is huge —
// GABlog posts are often one multi-thousand-word block).
function expandHit(
  slug: string,
  chunk: string,
): { excerpt: string; anchor: string | null; before?: string; after?: string } {
  const paras = paragraphsFor(slug);
  if (!paras) return { excerpt: chunk, anchor: null };
  const probe = chunk.length > 80 ? chunk.slice(0, 80) : chunk;
  let idx = paras.findIndex((p) => p.includes(probe));
  if (idx === -1) {
    const norm = (t: string) => t.normalize('NFKC').replace(/\s+/g, ' ').trim();
    const np = norm(probe);
    idx = paras.findIndex((p) => norm(p).includes(np));
  }
  if (idx === -1) return { excerpt: chunk, anchor: null };
  const para = paras[idx];
  const anchor = `p-${idx + 1}`;
  if (para.length <= 1400) {
    return { excerpt: para, anchor, before: ctxTail(paras[idx - 1]), after: ctxHead(paras[idx + 1]) };
  }
  // Window around the chunk, snapped outward to sentence boundaries.
  const at = Math.max(0, para.indexOf(probe));
  let start = Math.max(0, at - 400);
  let end = Math.min(para.length, at + chunk.length + 500);
  const back = para.lastIndexOf('. ', start);
  if (back > 0 && start - back < 300) start = back + 2;
  const fwd = para.indexOf('. ', end);
  if (fwd !== -1 && fwd - end < 300) end = fwd + 1;
  const excerpt = (start > 0 ? '…' : '') + para.slice(start, end).trim() + (end < para.length ? '…' : '');
  const beforeSrc = para.slice(0, start).trim() || paras[idx - 1];
  const afterSrc = para.slice(end).trim() || paras[idx + 1];
  return { excerpt, anchor, before: ctxTail(beforeSrc), after: ctxHead(afterSrc) };
}

// Semantic search. The browser embeds the query locally (bge-small) and POSTs
// the unit vector here; this endpoint only does cosine over the prebuilt corpus
// vectors and returns the closest passages. No model / onnxruntime runs in this
// function — just float math — so it stays small and fast.
//
// POST { vector: number[384] } → { results: [{slug,title,source,text,score}] }

export function OPTIONS() {
  return preflight(openCors());
}

export async function POST(request: Request) {
  {
    const limited = rateLimit(`semantic:${clientIp(request)}`, 30, 60_000);
    if (!limited.ok) {
      return Response.json(
        { error: 'Too many requests — slow down a little.' },
        { status: 429, headers: { 'Retry-After': String(limited.retryAfterSeconds) } }
      );
    }
  }

  let vector: unknown;
  let sources: unknown;
  let q: unknown;
  let full: unknown;
  let expand: unknown;
  try {
    ({ vector, sources, q, full, expand } = await request.json());
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  // Ask excerpts are hybrid: passages that match the question's distinctive
  // WORDING lead, meaning-matches follow. Embeddings alone miss a
  // half-remembered sentence ("tears in the social fabric") in favour of
  // passages that are merely about the same subject. Wording matches need no
  // model or index, so they also keep excerpts alive when either is down.
  // Optional content-source allow-list (the browser excludes the Chronicles &c.
  // by default). Absent/empty → search all sources.
  const allow = Array.isArray(sources) && sources.length > 0
    ? new Set((sources as unknown[]).filter((s): s is string => typeof s === 'string'))
    : undefined;

  const wording =
    expand === true && typeof q === 'string' && q.trim().length >= 2
      ? lexicalPassages(q.trim().slice(0, 500), 3, queryShape(q) === 'sentence').filter(w => !allow || allow.has(w.source))
      : [];
  const wordingOnly = () => {
    const out = wording.map((w) => {
      const { excerpt, anchor, before, after } = expandHit(w.slug, w.text);
      return { slug: w.slug, title: w.title, source: w.source, text: excerpt, anchor, before, after, score: 0.99 };
    });
    return Response.json({ results: out }, { headers: openCors() });
  };

  if (!semanticAvailable()) {
    if (wording.length > 0) return wordingOnly();
    return Response.json({ error: 'Semantic index unavailable' }, { status: 503 });
  }

  // Raw-text mode: embed server-side via the dedicated /api/embed function
  // (model + onnxruntime live there, not here). Lets Meaning search work with
  // zero client download and lets Ask retrieval go hybrid.
  if (!vector && typeof q === 'string' && q.trim().length >= 2) {
    try {
      const origin = new URL(request.url).origin;
      const r = await fetch(`${origin}/api/embed`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin },
        // /api/embed validates q at 2-500 chars — slice BEFORE sending or a
        // long combined query (question + synthesis) 400s and surfaces as 503.
        body: JSON.stringify({ q: q.trim().slice(0, 500) }),
      });
      if (r.ok) ({ vector } = await r.json());
    } catch {
      // fall through to the 503 below
    }
    if (!vector) {
      if (wording.length > 0) return wordingOnly();
      return Response.json({ error: 'Server-side embedding unavailable' }, { status: 503 });
    }
  }

  if (!Array.isArray(vector) || vector.length !== EMBED_DIM || !vector.every((x) => typeof x === 'number')) {
    return Response.json({ error: `vector must be ${EMBED_DIM} numbers` }, { status: 400 });
  }

  const ranked = semanticChunks(Float32Array.from(vector as number[]), expand === true ? 64 : 40, true, allow);

  // Short queries (the default chips: bare core vocabulary) ride on embeddings
  // alone, where the cosine band is too tight to separate passages that USE
  // the query's words from ones vaguely near them — nudge the ones that do.
  if (expand === true && typeof q === 'string') {
    const bases = queryBases(q);
    if (bases.length > 0 && bases.length <= 3) {
      for (const r of ranked) if (containsBases(r.text, bases)) r.score += 0.06;
      ranked.sort((a, b) => b.score - a.score);
    }
  }

  // Drop same-title duplicates (e.g. the pdf + ap copies of one article).
  const seenTitle = new Set<string>();
  const results = ranked
    .filter((c) => {
      const key = c.title.trim().toLowerCase();
      if (seenTitle.has(key)) return false;
      seenTitle.add(key);
      return true;
    })
    .slice(0, 24)
    .map((c) => ({
      slug: c.slug,
      title: c.title,
      source: c.source,
      // Trim to a readable snippet for result cards; internal callers (Ask
      // retrieval) pass full: true to get the whole passage for the prompt.
      text: full === true || expand === true || c.text.length <= 360
        ? c.text
        : c.text.slice(0, 360).replace(/\s+\S*$/, '') + '…',
      score: Math.round(c.score * 1000) / 1000,
    }));

  if (expand === true) {
    // Ask excerpts: paragraph-level verbatim excerpts with stable anchors,
    // deduped so two chunks of one paragraph surface once.
    const seen = new Set<string>();
    const expanded = [];
    // Wording matches first, scored just above the best meaning-match so the
    // client's "within 0.10 of the top" cut keeps the meaning-matches too.
    const lead = Math.min(0.999, (results[0]?.score ?? 0.98) + 0.01);
    for (const w of wording) {
      const { excerpt, anchor, before, after } = expandHit(w.slug, w.text);
      const key = `${w.slug}|${anchor ?? excerpt.slice(0, 60)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      expanded.push({ slug: w.slug, title: w.title, source: w.source, text: excerpt, anchor, before, after, score: lead });
    }
    for (const r of results) {
      const { excerpt, anchor, before, after } = expandHit(r.slug, r.text);
      const key = `${r.slug}|${anchor ?? excerpt.slice(0, 60)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      expanded.push({ ...r, text: excerpt, anchor, before, after });
      if (expanded.length >= 12) break;
    }
    return Response.json({ results: expanded }, { headers: openCors() });
  }

  return Response.json({ results }, { headers: openCors() });
}
