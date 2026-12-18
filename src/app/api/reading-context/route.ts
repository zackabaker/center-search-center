import { readingContext } from '@/lib/reader-context';
import { clientIp, isSameOrigin, rateLimit } from '@/lib/rate-limit';

// This lookup reads public material only. It never asks a model, spends a
// reader's allowance, stores selections, or publishes a question.
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return Response.json({}, { status: 403 });
  if (!rateLimit('reader:' + clientIp(request), 30, 60_000).ok) return Response.json({}, { status: 429 });
  const body = await request.json().catch(() => null);
  const { slug, text, anchor, question = '' } = body ?? {};
  if (typeof slug !== 'string' || slug.length > 220 || typeof anchor !== 'string'
      || typeof text !== 'string' || text.length > 2000 || typeof question !== 'string' || question.length > 500) {
    return Response.json({}, { status: 400 });
  }
  const context = readingContext(slug, anchor, text, question);
  if (!context) return Response.json({}, { status: 404 });
  return Response.json({ ...context, live: Boolean(process.env.ANTHROPIC_API_KEY) },
    { headers: { 'Cache-Control': 'no-store' } });
}
