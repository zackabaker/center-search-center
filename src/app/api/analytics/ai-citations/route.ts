import { QUESTIONS } from '@/lib/ai-citations';
import { grades, systems, reviewKey } from '@/lib/citation-reviews';
import { isSameOrigin } from '@/lib/rate-limit';

import { isOwner, mayRunJob } from '@/lib/analytics-auth';
import { getKV } from '@/lib/kv';
import { runCitationChecks } from '@/lib/ai-citations';

// Run a few AI-citation checks on demand (the daily cron does this through
// /api/analytics/daily). Each check is a paid model call with web search, so
// a run is small — two questions by default, five at most — and at most one
// may start per ten minutes, whoever asks.
//
// GET ?n=2 (or, for the owner, ?ids=a,b to re-ask named questions)
//   → { ok, checked: [{ id, cited, error? }] } for the owner; { ok } otherwise.

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request: Request) {
  if (!mayRunJob(request)) return new Response('Not found', { status: 404 });
  const kv = getKV();
  if (!kv) return Response.json({ ok: false }, { status: 503 });
  if ((await kv.set('aicite:lock', 1, { nx: true, ex: 600 })) === null) {
    return Response.json({ ok: true, skipped: 'ran in the last ten minutes' });
  }
  const params = new URL(request.url).searchParams;
  const n = Number(params.get('n')) || 2;
  // The owner may name the questions to re-ask (?ids=a,b).
  const ids = isOwner(request) ? params.get('ids')?.split(',').filter(Boolean) : undefined;
  const checks = await runCitationChecks(n, ids);
  return Response.json({
    ok: true,
    ...(isOwner(request)
      ? {
          checked: checks.map((c) => ({
            id: c.id,
            searched: c.searched,
            cited: c.cited,
            seenRank: c.seenRank,
            top: c.top.map((t) => t.host),
            error: c.error,
          })),
        }
      : {}),
  });
}

export async function POST(request: Request) {
  if (!isOwner(request) || !isSameOrigin(request)) return new Response('Not found', { status: 404 });
  const kv = getKV();
  if (!kv) return new Response(null, { status: 503 });
  const body = await request.json().catch(() => null);
  const { id, system, grade, cited, answer, source } = body ?? {};
  if (
    !QUESTIONS.some((q) => q.id === id) ||
    !systems.includes(system) ||
    !grades.includes(grade) ||
    typeof cited !== 'boolean' ||
    typeof answer !== 'string' ||
    !answer.trim() ||
    answer.length > 4000 ||
    typeof source !== 'string' ||
    source.length > 500 ||
    !/^https:\/\/center\.study\/(post|concepts|corpus|topics|author|generative-anthropology|q)\/[a-z0-9-]+(?:[/?#][^\s]*)?$/.test(
      source,
    )
  )
    return new Response(null, { status: 400 });
  const pipe = kv.pipeline();
  pipe.lpush(reviewKey, JSON.stringify({ id, system, grade, cited, at: Date.now(), answer, source }));
  pipe.ltrim(reviewKey, 0, 299);
  await pipe.exec();
  return Response.json({ ok: true });
}
