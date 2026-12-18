import { createHash } from 'node:crypto';
import { getUser } from '@/lib/auth';
import { isSameOrigin, rateLimit } from '@/lib/rate-limit';
import { cleanIdioms, getIdioms, setIdioms, storeAvailable } from '@/lib/user-store';

export const dynamic = 'force-dynamic';
const PRIVATE = { 'Cache-Control': 'private, no-store' };

// Namespacing only. This digest is not a credential. The signed session is
// still required. An old tab must never write under another reader's cookie.
const archiveScope = (sub: string) => createHash('sha256').update('archive:' + sub).digest('hex');

// GET /api/me/idioms → { idioms } — the signed-in reader's saved idioms.
export async function GET(request: Request) {
  const user = getUser(request);
  if (!user) return Response.json({ error: 'Not signed in' }, { status: 401 });
  if (!storeAvailable()) return new Response(null, { status: 503, headers: PRIVATE });
  return Response.json({ scope: archiveScope(user.sub), idioms: await getIdioms(user.sub) }, { headers: PRIVATE });
}

// PUT { idioms } — replace the stored list with the reader's current one.
export async function PUT(request: Request) {
  const user = getUser(request);
  if (!user) return Response.json({ error: 'Not signed in' }, { status: 401 });
  if (request.headers.get('x-archive-scope') !== archiveScope(user.sub)) return new Response(null, { status: 409, headers: PRIVATE });
  if (!storeAvailable()) return new Response(null, { status: 503, headers: PRIVATE });
  if (!isSameOrigin(request)) return Response.json({ error: 'Forbidden' }, { status: 403 });
  if (!rateLimit(`idioms:${user.sub}`, 60, 60_000).ok) return Response.json({ error: 'Too many requests' }, { status: 429 });
  let body: { idioms?: unknown };
  try { body = await request.json(); } catch { return Response.json({ error: 'Invalid JSON' }, { status: 400 }); }
  if (!Array.isArray(body?.idioms)) return new Response(null, { status: 400, headers: PRIVATE });
  const idioms = cleanIdioms(body.idioms);
  if (idioms.length !== body.idioms.length) return new Response(null, { status: 400, headers: PRIVATE });
  await setIdioms(user.sub, idioms);
  return Response.json({ ok: true, count: idioms.length }, { headers: PRIVATE });
}
