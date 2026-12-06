import { revalidatePath } from 'next/cache';
import { isOwner } from '@/lib/analytics-auth';
import { getKV } from '@/lib/kv';
import { SEARCH_TOPICS } from '@/lib/search-topics';
import { TOPIC_DECISIONS_KEY, topicDecisions } from '@/lib/topic-decisions';

// GET: which topics are dropped (public — search hides them), plus, for the
// owner, every keep / drop call. POST (owner only): { id, decision } where
// decision is 'keep', 'drop' or null to clear.

export async function GET(request: Request) {
  const all = await topicDecisions();
  const owner = isOwner(request);
  return Response.json(
    { dropped: Object.keys(all).filter((id) => all[id] === 'drop'), owner, ...(owner ? { decisions: all } : {}) },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}

export async function POST(request: Request) {
  if (!isOwner(request)) return Response.json({ error: 'forbidden' }, { status: 403 });
  const body = (await request.json().catch(() => null)) as { id?: string; decision?: string | null } | null;
  const id = body?.id ?? '';
  if (!SEARCH_TOPICS.some((t) => t.id === id)) return Response.json({ error: 'unknown topic' }, { status: 400 });
  const decision = body?.decision;
  if (decision !== 'keep' && decision !== 'drop' && decision !== null) {
    return Response.json({ error: 'bad decision' }, { status: 400 });
  }
  const kv = getKV();
  if (!kv) return Response.json({ error: 'store not configured' }, { status: 503 });
  if (decision) await kv.hset(TOPIC_DECISIONS_KEY, { [id]: decision });
  else await kv.hdel(TOPIC_DECISIONS_KEY, id);
  revalidatePath('/topics');
  revalidatePath(`/topics/${id}`);
  revalidatePath('/sitemap.xml');
  return Response.json({ ok: true, id, decision });
}
