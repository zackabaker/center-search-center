import { createHmac, randomBytes } from 'node:crypto';
import { authConfigured } from './auth';
import { getKV } from './kv';
import type { Contribution } from './community';
import type { Released } from './community-archive';

// Closed UTC days only. Every threshold is held at least 24 hours and
// published at midnight. Highlight votes accumulate over a four-week period.
// No day, time or visit order is exposed on individual passages.
const DAY = 86_400_000;
const WINDOW = 28;
const BANDS = [3, 5, 10, 25, 50, 100];
type Storage = { secret: string; kv: ReturnType<typeof getKV>; local?: ReturnType<typeof memory> };
type Batch = { key: string; expires: number; day?: string };
type Bucket = { voters: Set<string>; released: Map<string, number> };
function memory() {
  return new Map<string, Bucket>();
}
export function localStore(): Storage {
  return { secret: randomBytes(32).toString('hex'), kv: null, local: memory() };
}

// Preview servers must never borrow credentials from production analytics.
// An eventual deployment requires explicit configuration plus signed accounts.
const globals = globalThis as typeof globalThis & { __studyPreview?: Storage };
export function communityStore(): Storage | undefined {
  if (process.env.NODE_ENV !== 'production') return globals.__studyPreview ??= localStore();
  const secret = process.env.COMMUNITY_SIGNING_KEY;
  if (!secret || secret.length < 32 || !authConfigured()) return;
  const kv = getKV();
  if (kv) return { secret, kv };
}

function batch(day: number, action: Contribution['kind']): Batch {
  if (action === 'reading') {
    const label = new Date(day * DAY).toISOString().slice(0, 10);
    return { key: 'cs-share:r:' + label, expires: (day + 9) * DAY, day: label };
  }
  const start = Math.floor(day / WINDOW) * WINDOW;
  return { key: 'cs-share:h:' + start, expires: (start + WINDOW * 2 + 2) * DAY };
}

// Atomically deduplicate a per-item tag. Only a threshold crossing enters
// the public index. Hash field = item|band; value = first releasable day.
const ACCUMULATE = `
if redis.call('SADD', KEYS[1], ARGV[1]) == 1 then
  redis.call('EXPIREAT', KEYS[1], ARGV[2])
  local count = redis.call('SCARD', KEYS[1])
  for i = 5, #ARGV do
    if count == tonumber(ARGV[i]) then
      redis.call('HSETNX', KEYS[2], ARGV[3] .. '|' .. ARGV[i], ARGV[4])
      redis.call('EXPIREAT', KEYS[2], ARGV[2])
    end
  end
end
return 1`;

export async function contribute(store: Storage, action: Contribution['kind'], id: string, identity: string, now: number) {
  const day = Math.floor(now / DAY);
  const { key, expires } = batch(day, action);
  // Tags cannot be joined across titles, sentences or reporting windows.
  const tag = createHmac('sha256', store.secret).update(JSON.stringify(['vote', key, id, identity])).digest('hex');
  if (store.kv) {
    await store.kv.eval(ACCUMULATE, [key + ':' + id, key], [tag, expires / 1000, id, day + 2, ...BANDS]);
  } else if (store.local) {
    const bucket = store.local.get(key) ?? { voters: new Set<string>(), released: new Map<string, number>() };
    store.local.set(key, bucket);
    const mark = id + '|' + tag;
    if (bucket.voters.has(mark)) return;
    bucket.voters.add(mark);
    const count = Array.from(bucket.voters).filter(k => k.startsWith(id + '|')).length;
    if (BANDS.includes(count)) bucket.released.set(id + '|' + count, day + 2);
  }
}

export async function published(store: Storage, now: number): Promise<Released[]> {
  const day = Math.floor(now / DAY);
  const batches = [
    ...Array.from({ length: 7 }, (_, i) => batch(day - 2 - i, 'reading')),
    batch(day, 'highlights'), batch(day - WINDOW, 'highlights'),
    // Keep the last two delayed days visible across a window boundary.
    ...((day % WINDOW) < 2 ? [batch(day - 2 * WINDOW, 'highlights')] : []),
  ];
  let tables: (Record<string, number> | null)[];
  if (store.kv) {
    const pipeline = store.kv.pipeline();
    batches.forEach(({ key }) => pipeline.hgetall(key));
    tables = await pipeline.exec() as typeof tables;
  } else {
    const local = store.local!;
    for (const key of local.keys()) {
      if (!batches.some(b => b.key === key) && ![day, day - 1].some(d => batch(d, 'reading').key === key)) local.delete(key);
    }
    tables = batches.map(b => Object.fromEntries(local.get(b.key)?.released ?? []));
  }
  const rows: Released[] = [];
  tables.forEach((table, i) => {
    for (const [entry, release] of Object.entries(table ?? {})) {
      const [id, band] = entry.split('|');
      const readers = Number(band);
      if (Number(release) <= day && BANDS.includes(readers)) {
        rows.push({ day: batches[i].day, id, readers });
      }
    }
  });
  return rows;
}
