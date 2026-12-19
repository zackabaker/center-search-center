import { parseStage } from '@/lib/study-progress';
import { automationFamily } from '@/lib/ai-agents';
import { actionFor, activityPath, timingFor } from '@/lib/search-events';
import { readingSteps } from '@/lib/reading-steps';
import { isSameOrigin, rateLimit, clientIp } from '@/lib/rate-limit';
import { maskSid } from '@/lib/sid-mask';
import { isOwner } from '@/lib/analytics-auth';
import { isOwnerRequest } from '@/lib/owner-mark';
import { getKV } from '@/lib/kv';

// Anonymous navigation log — one entry per page a visitor opens, carrying the
// same ephemeral per-tab session token (sid) the search log carries, so a
// visit's trail (pages opened + searches run) can be read back together on
// the owner's /study console. Same privacy posture as the search log: no IP,
// no cookie, no user agent is stored; the sid is random, per-tab, and dies
// with the tab. Best-effort like every logger here: a failure must never
// affect the page.
//
// POST { sid, path, mine?, ref?, ev? } → { ok }
//   ev marks an engagement event inside the session ("read", or
//   "follow:<dest>:<where>" mirroring /api/convert's taxonomy) so a trail
//   shows not just pages opened but texts actually read and follows clicked.
// GET  ?raw=1 → { entries: [{ sid, path, mine?, ref?, ev?, t }] } (newest first)
//
// Alongside the capped list, every event feeds durable per-day aggregates —
// activity:day:YYYY-MM-DD hashes (views, per-path, per-referrer, per-event
// counts; ~400-day TTL) and activity:uniq:YYYY-MM-DD HyperLogLogs of sids —
// so daily traffic series survive long after the raw list has rolled over.

const LOG_KEY = 'activity:log'; // capped list of recent nav events (JSON entries)
const LOG_CAP = 20000;

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }
  // Nav events fire on every page change — allow a brisk reading pace.
  if (!rateLimit(`activity:${clientIp(request)}`, 120, 60_000).ok) {
    return Response.json({ ok: false }, { status: 429 });
  }
  if (automationFamily(request.headers.get('user-agent'))) {
    return Response.json({ ok: true, stored: false });
  }

  let body: {
    firstMs?: unknown; totalMs?: unknown; campaign?: unknown; sid?: unknown; path?: unknown; mine?: unknown; ref?: unknown; ev?: unknown;
    d?: unknown; l?: unknown; h?: unknown; hr?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const sid = typeof body.sid === 'string' && /^[a-z0-9]{4,12}$/i.test(body.sid) ? body.sid : null;
  // Site-relative paths only. The second character must not be '/' or '\':
  // '//evil.example' (and '/\evil.example', which browsers normalize to the
  // same) is a protocol-relative URL that would render on /sessions as a
  // clickable off-site link.
  const path =
    typeof body.path === 'string' && /^\/(?![/\\])/.test(body.path) && body.path.length <= 200
      ? activityPath(body.path)
      : null;
  if (!sid || !path) return Response.json({ ok: true, stored: false });
  // "pick:<rank>" = a result opened from /search (rank among the listed
  // texts) or a cited text opened from an /ask answer.
  // "human" = the session's first real input (pointer, touch, wheel, key).
  // "stay:<seconds>" = time a search's results were in view (trail only).
  if(typeof body.ev==='string' && body.ev.startsWith('study:')){
    const stage=parseStage(body.ev,Math.floor(Date.now()/86400000));
    const store=getKV();
    if(!stage||!store||body.mine===true||await isOwnerRequest(store,request))return Response.json({ok:true,stored:false});
    const key='activity:day:'+stage.day;
    try {
      await store.pipeline().hincrby(key,stage.key,1).expire(key,400*86400).exec();
      return Response.json({ok:true,stored:true});
    } catch {return Response.json({ok:true,stored:false})}
  }
  if (typeof body.ev==='string' && body.ev.startsWith('step:')){
    const step = body.ev.slice(5);
    if (!Object.hasOwn(readingSteps,step) || body.mine === true) return Response.json({ok:true,stored:false});
    const store=getKV();
    if(!store || await isOwnerRequest(store,request)) return Response.json({ok:true,stored:false});
    // Aggregate-only. No synthetic extra page or event in a reader's trail.
    const key='activity:day:'+new Date().toISOString().slice(0,10);
    try {
      await store.pipeline().hincrby(key,body.ev,1).expire(key,400*86400).exec();
      return Response.json({ok:true,stored:true});
    }catch { return Response.json({ok:true,stored:false}); }
  }
  const action = actionFor(body.ev);
  const timing = timingFor(action, body);
  const ev = action ? 'ux:' + action :
    typeof body.ev === 'string' && /^(follow|read|new|return|pick|human|stay|time|share|listen|save)(:[a-z0-9-]{1,20}){0,2}$/.test(body.ev)
      ? body.ev
      : undefined;
  // An unrecognised event must never be counted as a page view.
  if (body.ev !== undefined && !ev) return Response.json({ ok: true, stored: false });
  // A page opened in a session already known to be human carries h:1; the
  // "human" event itself may name the source that sent the visit (hostname).
  const human = ev === 'human' || (!ev && body.h === 1);
  const humanRef =
    ev === 'human' && typeof body.hr === 'string' && /^[a-z0-9.-]{1,80}$/i.test(body.hr)
      ? body.hr.toLowerCase()
      : undefined;
  // Sent once, with a session's first event: device class (one letter, from
  // viewport width) and the browser's primary language subtag. Coarse on
  // purpose — no user agent, no locale region, no geo.
  const dev = body.d === 'm' || body.d === 'd' ? body.d : undefined;
  const lang = typeof body.l === 'string' && /^[a-z]{2,3}$/.test(body.l) ? body.l : undefined;
  // External referrer, sent only with a session's first event — hostname only,
  // so a referring URL's own path/query never enters the log.
  let ref: string | undefined;
  if (typeof body.ref === 'string' && body.ref.length <= 200) {
    try {
      ref = new URL(body.ref).hostname.slice(0, 80) || undefined;
    } catch {
      /* not a URL — drop it */
    }
  }

  const kv = getKV();
  if (!kv) return Response.json({ ok: true, stored: false }); // KV not configured — no-op

  const mine = body.mine === true || (await isOwnerRequest(kv, request)) ? true : undefined;
  const now = Date.now();
  const campaign = !ev && typeof body.campaign === 'string' && /^[a-z0-9-]{1,48}$/.test(body.campaign) ? body.campaign : undefined;
  const entry = JSON.stringify({ campaign, sid, path, mine, ref, ev, ...timing, d: dev, l: lang, h: human && !ev ? 1 : undefined, t: now });
  const day = new Date(now).toISOString().slice(0, 10);
  const dayKey = `activity:day:${day}`;
  const uniqKey = `activity:uniq:${day}`;
  const humansKey = `activity:humans:${day}`;
  const TTL = 60 * 60 * 24 * 400;
  try {
    // One pipeline: the capped trail list + the durable daily aggregates.
    // EXPIREs ride at the end so a concurrent first-write can't leave a
    // TTL-less day key (same reasoning as /api/convert).
    const pipe = kv.pipeline();
    pipe.lpush(LOG_KEY, entry);
    pipe.ltrim(LOG_KEY, 0, LOG_CAP - 1);
    if (action) {
      // Use the same pipeline and retention as other reader engagement.
      if (!mine) {
        pipe.hincrby(dayKey, 'ev:ux:' + action, 1);
        if (['quote-open','quote-save','quote-forward'].includes(action) &&
          /^\/passage\/[a-z0-9-]{1,180}\/[1-9]\d{0,5}-[a-z0-9]{1,6}-[a-z0-9]{1,3}-[a-z0-9]{1,7}$/.test(path)) {
          pipe.hincrby(dayKey, 'quote:' + action.slice(6) + ':' + path, 1);
        }
        if (timing) {
          const base = 'ev:ux:' + action;
          pipe.hincrby(dayKey, base + ':timed', 1);
          pipe.hincrby(dayKey, base + ':firstMs', timing.firstMs);
          pipe.hincrby(dayKey, base + ':totalMs', timing.totalMs);
        }
      }
    } else if (ev?.startsWith('stay') || ev?.startsWith('time')) {
      /* trail only: no daily counter */
    } else if (ev === 'share' || ev === 'listen' || ev === 'save') {
      // Readers only: the owner's own shares stay in the trail, out of the counts.
      if (!mine) pipe.hincrby(dayKey, `ev:${ev}`, 1);
    } else if (ev) {
      // Picks collapse to one counter (the rank lives in the trail entry).
      pipe.hincrby(dayKey, ev.startsWith('pick') ? 'ev:pick' : `ev:${ev}`, 1);
      // Per-text read series ("r:" = all, "rm:" = the owner's share), the
      // read-side twin of the per-path view counts below.
      if (ev === 'read') {
        pipe.hincrby(dayKey, `r:${path}`, 1);
        if (mine) pipe.hincrby(dayKey, `rm:${path}`, 1);
      }
    } else {
      pipe.hincrby(dayKey, 'views', 1);
      if (mine) pipe.hincrby(dayKey, 'views:mine', 1);
      pipe.hincrby(dayKey, `p:${path}`, 1);
      if (mine) pipe.hincrby(dayKey, `pm:${path}`, 1);
    }
    if (ref) pipe.hincrby(dayKey, `ref:${ref}`, 1);
    if (!mine) {
      if (dev) pipe.hincrby(dayKey, `dev:${dev}`, 1);
      if (lang) pipe.hincrby(dayKey, `lang:${lang}`, 1);
      // Human-only counters: distinct human sessions per day (HyperLogLog),
      // per-path human views ("h:"), and the sources that sent them ("hr:").
      if (human) {
        pipe.pfadd(humansKey, sid);
        pipe.expire(humansKey, TTL);
        pipe.hincrby(dayKey, `h:${path}`, 1);
        if (humanRef) pipe.hincrby(dayKey, `hr:${humanRef}`, 1);
      }
    }
    pipe.pfadd(uniqKey, sid);
    pipe.expire(dayKey, TTL);
    pipe.expire(uniqKey, TTL);
    await pipe.exec();
  } catch {
    return Response.json({ ok: true, stored: false }); // never surface a logging failure
  }
  return Response.json({ ok: true, stored: true });
}

// Raw readout for the owner's analysis pulls. OWNER-ONLY: the trail data is
// what the gated /study console renders, so reading it requires the same
// csc-study cookie the console sets (src/lib/study-auth.ts) — everyone else
// gets the same 404 the console shows. The sid is still served MASKED
// (one-way hash, src/lib/sid-mask.ts) as defense in depth: even the owner's
// pulls never hold a token the POSTs would accept.
const RAW_CAP = 5000;

export async function GET(request: Request) {
  if (!isOwner(request)) {
    return new Response('Not found', { status: 404 });
  }
  if (!rateLimit(`activityread:${clientIp(request)}`, 30, 60_000).ok) {
    return Response.json({ entries: [] }, { status: 429 });
  }
  const kv = getKV();
  if (!kv) return Response.json({ entries: [] });
  if (new URL(request.url).searchParams.get('raw') !== '1') {
    return Response.json({ ok: true, see: '/analytics' });
  }
  try {
    const rows = (await kv.lrange(LOG_KEY, 0, RAW_CAP - 1)) as unknown[];
    const entries = rows
      .map((r) => {
        try { return typeof r === 'string' ? JSON.parse(r) : r; } catch { return null; }
      })
      .filter((e): e is Record<string, unknown> => !!e && typeof e === 'object')
      .map((e) => ({ ...e, sid: maskSid(e.sid) }));
    // private: an owner-gated response must never land in a shared cache.
    return Response.json({ entries }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return Response.json({ entries: [] });
  }
}
