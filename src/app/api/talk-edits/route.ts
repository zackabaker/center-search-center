import { revalidatePath } from 'next/cache';
import { isOwner } from '@/lib/analytics-auth';
import { getKV } from '@/lib/kv';
import { TALK_EDITS_KEY, TALK_PATH, talkBlock } from '@/lib/talk-edits';

// Owner only. POST { edits: { <block key>: <text> | null } } saves the talk's
// edited blocks; null, or text equal to the original, clears the edit so the
// block reads as the page source has it. Each replaced text is kept in a
// history list, newest first, so nothing typed over is lost.

const HISTORY_KEY = 'talk:intro:history';
const MAX_CHARS = 20_000;

export async function POST(request: Request) {
  if (!isOwner(request)) return Response.json({ error: 'forbidden' }, { status: 403 });
  const body = (await request.json().catch(() => null)) as { edits?: Record<string, string | null> } | null;
  const edits = body?.edits;
  if (!edits || typeof edits !== 'object') return Response.json({ error: 'no edits' }, { status: 400 });
  const kv = getKV();
  if (!kv) return Response.json({ error: 'store not configured' }, { status: 503 });

  const before = ((await kv.hgetall<Record<string, unknown>>(TALK_EDITS_KEY)) ?? {}) as Record<string, unknown>;
  const set: Record<string, string> = {};
  const clear: string[] = [];
  const history: string[] = [];
  const t = Date.now();
  for (const [id, value] of Object.entries(edits)) {
    const block = talkBlock(id);
    if (!block || block.kind === 'marker') return Response.json({ error: `unknown block ${id}` }, { status: 400 });
    if (value !== null && (typeof value !== 'string' || value.length > MAX_CHARS)) {
      return Response.json({ error: `bad text for ${id}` }, { status: 400 });
    }
    const text = value === null ? null : value.replace(/\r\n/g, '\n').trim();
    const was = before[id] != null ? String(before[id]) : block.text;
    const now = text === null || text === block.text ? block.text : text;
    if (was === now) continue;
    history.push(JSON.stringify({ id, was, t }));
    if (now === block.text) clear.push(id);
    else set[id] = now;
  }
  if (Object.keys(set).length) await kv.hset(TALK_EDITS_KEY, set);
  if (clear.length) await kv.hdel(TALK_EDITS_KEY, ...clear);
  if (history.length) {
    await kv.lpush(HISTORY_KEY, ...history);
    await kv.ltrim(HISTORY_KEY, 0, 999);
  }
  revalidatePath(TALK_PATH);
  return Response.json({ ok: true, saved: Object.keys(set).length + clear.length }, { headers: { 'Cache-Control': 'private, no-store' } });
}
