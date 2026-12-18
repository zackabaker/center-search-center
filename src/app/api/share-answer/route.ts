import { answerRecord } from '@/lib/answer-record';
import { createShare } from '@/lib/shared-answers';
import { clientIp, isSameOrigin, rateLimit } from '@/lib/rate-limit';

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  if (!rateLimit('answer-share:' + clientIp(request), 10, 60000).ok) return new Response(null, { status: 429 });
  if (!request.headers.get('content-type')?.startsWith('application/json')) return new Response(null, { status: 415 });
  if (Number(request.headers.get('content-length')) > 256000) return new Response(null, { status: 413 });
  const record = answerRecord(await request.json().catch(() => null));
  if (!record) return new Response(null, { status: 400 });
  try {
    const id = await createShare(record);
    return Response.json({ path: '/ask/shared/' + id }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return new Response(null, { status: 503 });
  }
}
