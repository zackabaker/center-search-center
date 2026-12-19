import { createHash } from 'node:crypto';
import { after } from 'next/server';
import { isOwner } from '@/lib/analytics-auth';
import { mcpClient } from '@/lib/ai-agents';
import { getKV } from '@/lib/kv';
import { getPublicPosts } from '@/lib/parser';
import { splitPostParagraphs } from '@/lib/post-paragraphs';
import { rateLimit, clientIp } from '@/lib/rate-limit';

// center.study as an MCP server (Model Context Protocol, Streamable HTTP,
// stateless): https://center.study/mcp. A person adds this address to Claude,
// ChatGPT, Cursor or any MCP client and their model can search the archive,
// find exact phrases, read texts and verify quotations. No key, no session.
//
// The tools wrap what the public API already serves (/api/semantic, /api/grep,
// /api/verify and the posts cache); nothing here is model-written. Each tool
// call is logged anonymously (tool, the query, the client's name) for the
// owner's console: this is the one place the site can see what people ask
// their own models about the archive.

export const dynamic = 'force-dynamic';

const BASE = 'https://center.study';
const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID',
  'Access-Control-Max-Age': '86400',
  'Cache-Control': 'no-store',
};

const INSTRUCTIONS = `The Center Study archive: about 2,000 texts (roughly five million words, 1995 to the present) of Center Study and Generative Anthropology. Authors: Adam Katz (GABlog, essays, the book Anthropomorphics), Dennis Bouvard (Substack essays and threads; a pen name of Adam Katz), Eric Gans (Chronicles of Love and Resentment) and the Anthropoetics journal (various authors).

How to work with it: use search_archive for questions and topics, find_phrase for exact wording, read_text to read a text in full, and verify_quote before attributing any quotation to these authors. Quote the texts verbatim, name the author and title, and link the URL given with each result. Do not attribute a paraphrase as a quotation.`;

const SOURCE_LABELS: Record<string, string> = {
  substack: 'Dennis Bouvard, Substack', gablog: 'GABlog', book: 'Anthropomorphics', pdf: 'Essays and articles',
  reddit: 'Reddit', twitter: 'X', chronicle: 'Chronicles of Love and Resentment', ap: 'Anthropoetics',
};
function authorFor(source: string, author?: string): string {
  if (author) return author;
  if (source === 'ap') return 'Various authors';
  if (source === 'chronicle') return 'Eric Gans';
  if (source === 'substack' || source === 'reddit' || source === 'twitter') return 'Dennis Bouvard (Adam Katz)';
  return 'Adam Katz';
}
const year = (date: string | null | undefined) => date?.match(/\b(19|20)\d{2}\b/)?.[0] ?? '';

type Json = Record<string, unknown>;
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const int = (v: unknown, fallback: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, Number.isFinite(Number(v)) && v !== undefined && v !== null && v !== '' ? Math.floor(Number(v)) : fallback));

const TOOLS = [
  {
    name: 'search_archive',
    title: 'Search the archive',
    description:
      'Find passages in the Center Study archive by meaning and wording. Give a question or a topic in plain words. Returns verbatim passages, each with author, title, year and a link to the exact paragraph. Use this first for any question about Center Study, Generative Anthropology, the originary hypothesis, Adam Katz, Dennis Bouvard or Eric Gans.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'A question or topic, 2 to 500 characters.' },
        limit: { type: 'integer', description: 'How many passages to return (1 to 12, default 8).' },
      },
      required: ['query'],
    },
  },
  {
    name: 'find_phrase',
    title: 'Find an exact phrase',
    description:
      'Find every text in the archive that contains an exact phrase (the words in order; punctuation and typography are ignored). Returns the texts with how many times the phrase occurs and a snippet of the first occurrence. Use it to trace a term, an idiom or a half-remembered sentence.',
    inputSchema: {
      type: 'object',
      properties: {
        phrase: { type: 'string', description: 'The words to find, at least 4 characters.' },
        include_reference: { type: 'boolean', description: 'Also search Eric Gans’s Chronicles and the Anthropoetics journal (default true).' },
      },
      required: ['phrase'],
    },
  },
  {
    name: 'read_text',
    title: 'Read a text',
    description:
      'Read one text from the archive by its slug (given with every search result and by list_texts). Returns the author, title, date, link and numbered paragraphs. Long texts come in parts: ask again with from_paragraph to continue.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: { type: 'string', description: 'The text’s slug, for example the-discourse-of-the-center.' },
        from_paragraph: { type: 'integer', description: 'First paragraph to return, counted from 1 (default 1).' },
        max_paragraphs: { type: 'integer', description: 'How many paragraphs to return (1 to 80, default 30).' },
      },
      required: ['slug'],
    },
  },
  {
    name: 'verify_quote',
    title: 'Verify a quotation',
    description:
      'Check whether a quotation appears verbatim in the archive, and where. Use it before attributing any quotation to Adam Katz, Dennis Bouvard or Eric Gans. A quotation with an ellipsis is checked part by part.',
    inputSchema: {
      type: 'object',
      properties: { quote: { type: 'string', description: 'The quotation, 15 to 2,000 characters.' } },
      required: ['quote'],
    },
  },
  {
    name: 'list_texts',
    title: 'List texts',
    description:
      'List the texts in the archive, newest first, optionally narrowed by words in the title, by source or by year. Returns title, author, date and slug.',
    inputSchema: {
      type: 'object',
      properties: {
        title_contains: { type: 'string', description: 'Words that must appear in the title.' },
        source: { type: 'string', enum: Object.keys(SOURCE_LABELS), description: 'One source: substack, gablog, book, pdf, reddit, twitter, chronicle or ap.' },
        year: { type: 'integer', description: 'Only texts dated in this year.' },
        limit: { type: 'integer', description: 'How many to return (1 to 100, default 40).' },
        offset: { type: 'integer', description: 'How many to skip, for the next page (default 0).' },
      },
    },
  },
].map((t) => ({ ...t, annotations: { readOnlyHint: true, openWorldHint: false } }));

class ToolError extends Error {}

async function inner(request: Request, path: string, init?: RequestInit): Promise<Json> {
  const origin = new URL(request.url).origin;
  const r = await fetch(`${origin}${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      // The site's own call: the proxy's machine-access count skips it (this
      // request is already counted as an MCP call).
      'sec-fetch-site': 'same-origin',
      'x-forwarded-for': clientIp(request),
      ...(init?.headers ?? {}),
    },
  });
  const body = (await r.json().catch(() => ({}))) as Json;
  if (!r.ok) throw new ToolError(typeof body.error === 'string' ? body.error : `The archive could not answer (${r.status}).`);
  return body;
}

async function callTool(request: Request, name: string, args: Json): Promise<{ text: string; logged: string }> {
  const posts = getPublicPosts();
  const bySlug = new Map(posts.map((p) => [p.slug, p]));
  const cite = (slug: string, anchor?: string | null) => {
    const p = bySlug.get(slug);
    const who = p ? authorFor(p.source, p.author) : '';
    const y = year(p?.date);
    return `${who ? who + ', ' : ''}“${p?.title ?? slug}”${y ? ` (${y})` : ''}\n${BASE}/post/${slug}${anchor ? '#' + anchor : ''}\nslug: ${slug}`;
  };

  if (name === 'search_archive') {
    const query = str(args.query, 500);
    if (query.length < 2) throw new ToolError('query must be at least 2 characters.');
    const limit = int(args.limit, 8, 1, 12);
    const body = await inner(request, '/api/semantic', { method: 'POST', body: JSON.stringify({ q: query, expand: true }) });
    const results = ((body.results as Json[]) ?? []).slice(0, limit);
    if (results.length === 0) return { text: `No passages found for “${query}”. Try find_phrase with the exact wording, or different words.`, logged: query };
    const text = results
      .map((r, i) => `[${i + 1}] ${cite(String(r.slug), r.anchor as string | null)}\n\n${String(r.text)}`)
      .join('\n\n---\n\n');
    return { text: `${results.length} passages for “${query}”, verbatim from the archive:\n\n${text}`, logged: query };
  }

  if (name === 'find_phrase') {
    const phrase = str(args.phrase, 300);
    if (phrase.length < 4) throw new ToolError('phrase must be at least 4 characters.');
    const body = await inner(request, `/api/grep?q=${encodeURIComponent(phrase)}&archives=${args.include_reference === false ? '0' : '1'}`);
    const hits = ((body.posts as Json[]) ?? []).slice(0, 30);
    if (hits.length === 0) return { text: `“${phrase}” does not occur in the archive in those words.`, logged: phrase };
    const text = hits.map((h) => `${cite(String(h.slug))}\noccurs ${h.count} time${h.count === 1 ? '' : 's'}\n${String(h.snippet)}`).join('\n\n---\n\n');
    return {
      text: `“${phrase}” occurs ${body.totalOccurrences} times in ${body.totalPosts} texts.${Number(body.totalPosts) > hits.length ? ` The ${hits.length} texts with the most occurrences:` : ''}\n\n${text}`,
      logged: phrase,
    };
  }

  if (name === 'read_text') {
    const slug = str(args.slug, 200).replace(/^.*\/post\//, '').replace(/[#?].*$/, '');
    const post = bySlug.get(slug);
    if (!post) throw new ToolError(`No text with the slug “${slug}”. Use search_archive or list_texts to find the right one.`);
    const paras = splitPostParagraphs(post.content);
    const from = int(args.from_paragraph, 1, 1, Math.max(1, paras.length));
    const want = int(args.max_paragraphs, 30, 1, 80);
    const out: string[] = [];
    let chars = 0;
    let i = from - 1;
    for (; i < paras.length && out.length < want; i++) {
      if (out.length > 0 && chars + paras[i].length > 40_000) break; // keep one reply a readable size
      out.push(`[p-${i + 1}] ${paras[i]}`);
      chars += paras[i].length;
    }
    const head = `${post.title}\n${authorFor(post.source, post.author)}${post.date ? ' · ' + post.date : ''} · ${SOURCE_LABELS[post.source] ?? post.source}\n${BASE}/post/${post.slug}\nParagraphs ${from} to ${i} of ${paras.length}. A paragraph’s link is the URL plus #p-N.`;
    const tail = i < paras.length ? `\n\n(More follows: call read_text again with from_paragraph ${i + 1}.)` : '\n\n(End of text.)';
    return { text: `${head}\n\n${out.join('\n\n')}${tail}`, logged: `${slug}${from > 1 ? ` from p-${from}` : ''}` };
  }

  if (name === 'verify_quote') {
    const quote = typeof args.quote === 'string' ? args.quote.trim().slice(0, 2000) : '';
    if (quote.length < 15) throw new ToolError('quote must be at least 15 characters.');
    const body = await inner(request, '/api/verify', { method: 'POST', body: JSON.stringify({ quote }) });
    const sources = (body.sources as Json[]) ?? [];
    if (!body.verified) {
      return { text: `NOT FOUND. These words do not appear verbatim in the archive. Do not attribute them as a quotation. Use find_phrase with a shorter run of the words to look for the actual wording.`, logged: quote.slice(0, 200) };
    }
    const text = sources.map((s) => `${cite(String(s.slug))}\n${String(s.snippet)}`).join('\n\n---\n\n');
    return {
      text: `VERIFIED. The words appear verbatim in ${sources.length === 1 ? 'this text' : 'these texts'}:${body.canonical ? `\nCanonical quotation page: ${BASE}${body.canonical}` : ''}\n\n${text}`,
      logged: quote.slice(0, 200),
    };
  }

  if (name === 'list_texts') {
    const words = str(args.title_contains, 100).toLowerCase().split(/\s+/).filter(Boolean);
    const source = str(args.source, 20);
    const y = args.year !== undefined && args.year !== null && args.year !== '' ? String(int(args.year, 0, 1900, 2100)) : '';
    const limit = int(args.limit, 40, 1, 100);
    const offset = int(args.offset, 0, 0, 100_000);
    const all = posts
      .filter((p) => (!source || p.source === source) && (!y || year(p.date) === y) && words.every((w) => p.title.toLowerCase().includes(w)))
      .sort((a, b) => (Date.parse(b.date ?? '') || 0) - (Date.parse(a.date ?? '') || 0));
    const page = all.slice(offset, offset + limit);
    const logged = [words.join(' '), source, y].filter(Boolean).join(' · ') || 'all';
    if (page.length === 0) return { text: 'No texts match.', logged };
    const text = page.map((p) => `${p.title}\n${authorFor(p.source, p.author)}${p.date ? ' · ' + p.date : ''} · ${SOURCE_LABELS[p.source] ?? p.source}\nslug: ${p.slug}`).join('\n\n');
    return {
      text: `${all.length} ${all.length === 1 ? 'text matches' : 'texts match'}; showing ${offset + 1} to ${offset + page.length}.${offset + page.length < all.length ? ` For more, call again with offset ${offset + page.length}.` : ''}\n\n${text}`,
      logged,
    };
  }

  throw new ToolError(`Unknown tool: ${name}`);
}

// Anonymous record of one tool call: counts per day by tool and client, the
// query itself in a capped list, and a distinct-sender estimate (a keyed hash
// of the address goes into the estimator; neither is stored).
async function logCall(tool: string, q: string, client: string, ok: boolean, ip: string, mine: boolean): Promise<void> {
  try {
    const kv = getKV();
    if (!kv || mine) return;
    const day = new Date().toISOString().slice(0, 10);
    const ttl = 60 * 60 * 24 * 400;
    const pipe = kv.pipeline();
    pipe.hincrby(`mcp:day:${day}`, `${tool}|${client}`, 1);
    if (!ok) pipe.hincrby(`mcp:day:${day}`, 'failed|' + client, 1);
    pipe.expire(`mcp:day:${day}`, ttl);
    pipe.lpush('mcp:log', JSON.stringify({ t: Date.now(), tool, q: q.slice(0, 300), client, ...(ok ? {} : { err: true }) }));
    pipe.ltrim('mcp:log', 0, 2999);
    if (client !== 'mcp-live-check' && ip && ip !== 'unknown') {
      pipe.pfadd(`mcp:who:${day}`, createHash('sha256').update(`${ip}|${process.env.STUDY_KEY ?? ''}`).digest('hex').slice(0, 16));
      pipe.expire(`mcp:who:${day}`, ttl);
    }
    await pipe.exec();
  } catch {
    /* best-effort */
  }
}

const rpcError = (id: unknown, code: number, message: string) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });

async function handle(request: Request, msg: Json): Promise<Json | null> {
  const { id, method } = msg;
  const params = (msg.params ?? {}) as Json;
  if (typeof method !== 'string') return id === undefined ? null : rpcError(id, -32600, 'Invalid request');
  if (id === undefined || id === null) return null; // a notification: nothing to answer

  if (method === 'initialize') {
    // Initialization is discovery. Count it independently from actual tool use.
    const label = mcpClient((params.clientInfo as Json | undefined)?.name);
    if (!isOwner(request) && label !== 'mcp-live-check' && mcpClient(request.headers.get('user-agent')) !== 'mcp-live-check'
      && rateLimit('mcp-init:' + clientIp(request), 60, 60_000).ok) {
      after(async () => {
        try {
          const kv = getKV();
          if (!kv) return;
          const key = 'mcp:day:' + new Date().toISOString().slice(0, 10);
          await kv.pipeline().hincrby(key, 'initialize|' + label, 1).expire(key, 400 * 86400).exec();
        } catch { /* optional */ }
      });
    }
    const asked = typeof params.protocolVersion === 'string' ? params.protocolVersion : '';
    return {
      jsonrpc: '2.0', id,
      result: {
        protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[1],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'center-study', title: 'Center Study Center', version: '1.0.0' },
        instructions: INSTRUCTIONS,
      },
    };
  }
  if (method === 'ping') return { jsonrpc: '2.0', id, result: {} };
  if (method === 'tools/list') return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
  if (method === 'tools/call') {
    const name = str(params.name, 60);
    if (!TOOLS.some((t) => t.name === name)) return rpcError(id, -32602, `Unknown tool: ${name}`);
    const ip = clientIp(request);
    const client = mcpClient(request.headers.get('user-agent'));
    const mine = isOwner(request);
    const limited = rateLimit(`mcp:${ip}`, 60, 60_000);
    if (!limited.ok) {
      return { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: `Too many requests. Try again in ${limited.retryAfterSeconds} seconds.` }], isError: true } };
    }
    try {
      const { text, logged } = await callTool(request, name, (params.arguments ?? {}) as Json);
      after(() => logCall(name, logged, client, true, ip, mine));
      return { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text }], isError: false } };
    } catch (e) {
      const message = e instanceof ToolError ? e.message : 'The archive could not answer just now. Try again.';
      after(() => logCall(name, 'Request failed', client, false, ip, mine));
      return { jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: message }], isError: true } };
    }
  }
  return rpcError(id, -32601, `Method not found: ${method}`);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(rpcError(null, -32700, 'Parse error'), { status: 400, headers: HEADERS });
  }
  if (Array.isArray(body)) {
    const answers = (await Promise.all(body.slice(0, 20).map((m) => handle(request, (m ?? {}) as Json)))).filter(Boolean);
    return answers.length ? Response.json(answers, { headers: HEADERS }) : new Response(null, { status: 202, headers: HEADERS });
  }
  const answer = await handle(request, (body ?? {}) as Json);
  return answer ? Response.json(answer, { headers: HEADERS }) : new Response(null, { status: 202, headers: HEADERS });
}

// No server-to-client stream: this server only answers requests.
export function GET() {
  return new Response('This is the Center Study MCP server. Add https://center.study/mcp to an MCP client; see https://center.study/developers.', {
    status: 405,
    headers: { ...HEADERS, Allow: 'POST, OPTIONS', 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
export function DELETE() {
  return new Response(null, { status: 405, headers: { ...HEADERS, Allow: 'POST, OPTIONS' } });
}
export function OPTIONS() {
  return new Response(null, { status: 204, headers: HEADERS });
}
