import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { getUser, publicOrigin, readCookie } from '@/lib/auth';
import { rateLimit, clientIp } from '@/lib/rate-limit';
import { communityStore, contribute, published } from '@/lib/community-store';
import { getKV } from '@/lib/kv';
import { itemId, publicFeed, previewFeed, recentReadings } from '@/lib/community-archive';
import type { Preferences, Community } from '@/lib/community';

const COOKIE = 'cs-community-v1';
const noStore = { 'Cache-Control': 'private, no-store' };
const publicCache = { 'Cache-Control': 'public, max-age=300, s-maxage=900' };
type Store = NonNullable<ReturnType<typeof communityStore>>;
const sign = (secret: string, s: string) => createHmac('sha256', secret).update(s).digest('base64url');

function status(req: Request, store?: Store) {
  const prefs: Preferences = { mode: 'disabled', reading: false, highlights: false };
  let identity = '';
  if (!store) return { prefs, identity };
  // Local-only guests get a random nonce. Live votes require a valid session.
  let encoded = '';
  try { encoded = readCookie(req, COOKIE) ?? ''; } catch { /* malformed cookie */ }
  const [nonce, flags, exp, mac] = encoded.split('.');
  const user = store.local ? null : getUser(req);
  prefs.mode = store.local ? 'local' : user ? 'member' : 'sign-in';
  if (prefs.mode === 'sign-in') return { prefs, identity };
  identity = store.local ? nonce : user!.sub;
  if (!/^[a-f0-9]{32}$/.test(nonce) || !/^[01]{2}$/.test(flags) || !(Number(exp) > Date.now()) || !mac) return { prefs, identity: user?.sub ?? '' };
  const expected = sign(store.secret, JSON.stringify(['consent', nonce, identity, flags, exp]));
  if (Buffer.byteLength(mac) !== expected.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(expected))) return { prefs, identity: user?.sub ?? '' };
  prefs.reading = flags[0] === '1';
  prefs.highlights = flags[1] === '1';
  return { prefs, identity };
}

// Collapse simultaneous page requests into one aggregate read even when
// the deployment has no CDN. Never cache browser-specific settings here.
let cached: { until: number; value: Promise<Community> } | undefined;
async function combinedFeed(store?: Store): Promise<Community> {
  const now = Date.now();
  const data = publicFeed(store ? await published(store, now).catch(() => []) : []);
  // The isolated draft reads only a sanitized owner export. The public
  // deployment reads aggregate counters directly without this file.
  if (store?.local) {
    if (process.env.NODE_ENV === 'development') {
      try {
        const { readFile } = await import('node:fs/promises');
        const file = await readFile(process.cwd() + '/.local-preview/recent-reading.json', 'utf8');
        const { rows, asOf } = JSON.parse(file);
        return { ...data, readings: recentReadings(rows), asOf };
      } catch { /* An empty development checkout has no export. */ }
    }
    return data;
  }
  const kv = getKV();
  if (!kv) return data;
  // Read only the daily counters already maintained by /api/activity.
  // Never fetch per-visitor logs. The current partial day is excluded.
  const days = Array.from({length:28}, (_,i) => new Date(now - (i+1)*86400000).toISOString().slice(0,10));
  const pipe = kv.pipeline();
  for (const day of days) pipe.hgetall('activity:day:' + day);
  const totals = await pipe.exec<(Record<string,unknown> | null)[]>().catch(() => []);
  const recent = recentReadings(days.map((day,i) => ({day, counts: totals[i]})));
  const titles = new Map(data.readings.map(row => [row.slug, row]));
  for (const row of recent) {
    const other = titles.get(row.slug);
    if (!other || other.day < row.day) titles.set(row.slug, row);
  }
  data.readings = [...titles.values()].sort((a,b) => b.day.localeCompare(a.day)).slice(0,40);
  return data;
}

async function snapshot(store?: Store) {
  if (store?.local) return combinedFeed(store);
  if (!cached || cached.until < Date.now()) {
    cached = { until: Date.now() + 3_600_000, value: combinedFeed(store) };
  }
  try { return await cached.value; } catch (error) { cached = undefined; throw error; }
}

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;

  const store = communityStore();
  if (params.has('preferences')) return Response.json(status(req, store).prefs, { headers: noStore });
  try {
    const data = await snapshot(store);
    const result = params.get('preview') === '1'
      ? { ...data, preview: true, highlights: previewFeed().highlights } : data;
    return Response.json(result, { headers: store?.local ? noStore : publicCache });
  } catch {
    return new Response(null, { status: 503, headers: noStore });
  }
}

export async function POST(req: Request) {
  const reject = (status: number) => new Response(null, { status, headers: noStore });
  const origin = req.headers.get('origin');
  const site = req.headers.get('sec-fetch-site');
  if (!origin || (site && site !== 'same-origin') ||
      (origin !== new URL(req.url).origin && origin !== publicOrigin(req)) ||
      req.headers.get('content-type')?.split(';')[0] !== 'application/json') return reject(403);
  const store = communityStore();
  if (!store) return reject(503);
  const { prefs, identity } = status(req, store);
  if (prefs.mode === 'sign-in') return reject(401);
  const limited = rateLimit('cs-share:' + sign(store.secret, 'limit:' + clientIp(req)), 40, 60_000);
  if (!limited.ok) return reject(429);
  if (Number(req.headers.get('content-length')) > 600) return reject(413);
  let body;
  try {
    const text = await req.text();
    if (text.length > 600) return reject(413);
    body = JSON.parse(text);
  } catch {
    return reject(400);
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return reject(400);
  const keys = Object.keys(body).sort().join(',');
  if (body.kind === 'preferences') {
    if (keys !== 'highlights,kind,reading' || typeof body.reading !== 'boolean' || typeof body.highlights !== 'boolean') return reject(400);
    const flags = Number(body.reading) + '' + Number(body.highlights);
    const seconds = flags === '00' ? 0 : 90 * 86400;
    const nonce = store.local && identity ? identity : randomBytes(16).toString('hex');
    const exp = String(Date.now() + seconds * 1000);
    const mac = sign(store.secret, JSON.stringify(['consent', nonce, store.local ? nonce : identity, flags, exp]));
    const value = seconds ? [nonce, flags, exp, mac].join('.') : '';
    const secure = origin.startsWith('https:') ? '; Secure' : '';
    const cookie = COOKIE + '=' + value + '; Max-Age=' + seconds + '; Path=/api/community; HttpOnly; SameSite=Strict' + secure;
    return Response.json({ mode: prefs.mode, reading: body.reading, highlights: body.highlights }, { headers: { ...noStore, 'Set-Cookie': cookie } });
  }
  if (body.kind === 'reading' ? keys !== 'kind,slug' : body.kind !== 'highlights' || keys !== 'anchor,fingerprint,kind,sentence,slug') return reject(400);
  if (!(body.kind === 'reading' ? prefs.reading : prefs.highlights) || !identity) return reject(403);
  const id = itemId(body);
  if (!id) return reject(400);
  try {
    await contribute(store, body.kind, id, identity, Date.now());
    return new Response(null, { status: 204, headers: noStore });
  } catch {
    return reject(503);
  }
}
