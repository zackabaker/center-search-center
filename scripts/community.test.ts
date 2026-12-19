import { strict as assert } from 'node:assert';
import test from 'node:test';
import { splitPostParagraphs } from '../src/lib/post-paragraphs';
import { getPublicPosts } from '../src/lib/parser';
import { selectedSentence, fingerprint, cleanLine } from '../src/lib/community';
import { itemId, publicFeed, previewFeed, recentReadings } from '../src/lib/community-archive';
import { contribute, published, localStore } from '../src/lib/community-store';
import { GET, POST } from '../src/app/api/community/route';

const DAY = 86_400_000;
const now = Date.UTC(2026, 11, 18, 22, 50);
const slug = 'on-deferral';
const read = { kind: 'reading', slug } as const;
const first = previewFeed().highlights.find(h => h.slug === slug)!;
const cardId = async () => ({
  kind: 'highlights' as const, slug, anchor: first.anchor, sentence: 0, fingerprint: await fingerprint(first.text),
});

test('A preview links to real sentences in public texts and is separate from reader activity', async () => {
  const demo = previewFeed();
  assert.equal(demo.preview, true);
  assert.equal(demo.readings.length, 0);
  assert.equal(demo.highlights.length, 6);
  for (const h of demo.highlights) {
    const post = getPublicPosts().find(p => p.slug === h.slug)!;
    const paragraph = splitPostParagraphs(post.content)[Number(h.anchor.slice(2)) - 1];
    assert.ok(cleanLine(paragraph).includes(h.text));
  }
  assert.deepEqual(publicFeed(await published(localStore(), now)), { preview: false, readings: [], highlights: [] });
});

test('A partial selection votes for its public sentence without retaining a private selection', () => {
  const line = 'The next line is a useful public sentence.';
  const p = 'A different sentence. ' + line + ' Another one.';
  assert.deepEqual(selectedSentence(p, 'line is a  useful public'), { sentence: 1, text: line });
  assert.equal(selectedSentence(p, '私人 text that the reader typed'), undefined);
  assert.equal(selectedSentence(p, 'line'), undefined);
  assert.equal(selectedSentence(p + p, line), undefined);
});

test('A stale fingerprint, bad slug or out-of-bounds anchor cannot create a passage', async () => {
  const card = await cardId();
  assert.ok(itemId(card));
  assert.equal(itemId({ ...card, fingerprint: '000' }), undefined);
  assert.equal(itemId({ ...card, sentence: -1 }), undefined);
  assert.equal(itemId({ ...card, sentence: 2000 }), undefined);
  assert.equal(itemId({ ...card, anchor: 'p-00001' }), undefined);
  assert.equal(itemId({ ...card, slug: 'no-such-essay' }), undefined);
  assert.equal(itemId({ ...read, slug: '../my-study' }), undefined);
  assert.equal(publicFeed([{ id: 'no-such-essay', readers: 5, day: '2026-12-17' }]).readings.length, 0);
  assert.equal(publicFeed([{ id: itemId(card)! + '0', readers: 10 }]).highlights.length, 0);
});

test('Multiple readings by the same reader never meet a three-reader threshold', async () => {
  const store = localStore();
  for (const id of ['a', 'a', 'b', 'b', 'b']) await contribute(store, 'reading', slug, id, now);
  assert.deepEqual(await published(store, now + DAY * 4), []);
});

test('A rolling week of UTC batches hides live visits, rounds audience sizes and collapses duplicates', async () => {
  const store = localStore();
  for (const id of ['a', 'b', 'c', 'd']) {
    await contribute(store, 'reading', slug, id, now);
    await contribute(store, 'reading', slug, id, now + DAY);
  }
  assert.deepEqual(await published(store, now + DAY), []);
  assert.deepEqual(publicFeed(await published(store, now + 2 * DAY)).readings.map(h => [h.day, h.readers]), [['2026-12-18', 3]]);
  assert.deepEqual(publicFeed(await published(store, now + 3 * DAY)).readings.map(h => [h.day, h.readers]), [['2026-12-19', 3]]);
  assert.deepEqual(await published(store, now + 10 * DAY), []);
});

test('Highlight votes accumulate across days, including the last day of the window, with independent delayed bands', async () => {
  const store = localStore();
  const end = Math.floor(now / (DAY * 28)) * 28 * DAY;
  const id = itemId(await cardId())!;
  for (let i = 0; i < 5; i++) await contribute(store, 'highlights', id, 'person-' + i, end - (5 - i) * DAY);
  const marks = async (date: number) => publicFeed(await published(store, date)).highlights;
  assert.equal((await marks(end - 2 * DAY)).length, 0);
  assert.equal((await marks(end - DAY))[0].readers, 3);
  assert.equal((await marks(end))[0].readers, 3);
  assert.equal((await marks(end + DAY))[0].readers, 5);
  assert.deepEqual(Object.keys((await marks(end + DAY))[0]).sort(), ['anchor', 'readers', 'slug', 'text', 'title']);
  assert.equal(JSON.stringify(Array.from(store.local!.values(), b => Array.from(b.voters))).includes('person-'), false);
  assert.deepEqual(await marks(end + 31 * DAY), []);
});

// These route tests stay entirely in memory. Never run them against live KV.
const dry = { skip: process.env.NODE_ENV === 'production' };
const origin = 'http://127.0.0.1:3200';
const endpoint = origin + '/api/community';
const consent = { kind: 'preferences', reading: true, highlights: false };
const post = (body: unknown, cookie = '', source = origin) => POST(new Request(endpoint, {
  method: 'POST', headers: { origin: source, cookie, 'content-type': 'application/json' }, body: JSON.stringify(body),
}));
const cookieOf = (res: Response) => res.headers.get('set-cookie')!.split(';')[0];
const prefs = (cookie = '') => GET(new Request(endpoint + '?preferences=1', { headers: { cookie } }));

test('No consent, invalid signature or cross-site event ever contributes', dry, async () => {
  assert.deepEqual(await (await prefs()).json(), { reading: false, highlights: false, mode: 'local' });
  assert.equal((await post(read)).status, 403);
  assert.equal((await post(consent, '', 'https://external.example')).status, 403);
  const res = await post(consent);
  const c = cookieOf(res);
  assert.equal((await post(read, c + 'x')).status, 403);
  assert.equal((await post(await cardId(), c.replace('.10.', '.11.'))).status, 403);
  assert.match(res.headers.get('set-cookie')!, /HttpOnly; SameSite=Strict/);
  assert.match(res.headers.get('cache-control')!, /no-store/);
});

test('Independent sharing settings, no free text and an explicit opt-out', dry, async () => {
  const c = cookieOf(await post(consent));
  assert.equal((await post(read, c)).status, 204);
  assert.equal((await post(await cardId(), c)).status, 403);
  assert.equal((await post({ ...read, text: 'notes' }, c)).status, 400);
  assert.equal((await post({ ...read, slug: 'private' }, c)).status, 400);
  const c2 = cookieOf(await post({ ...consent, reading: false, highlights: true }, c));
  assert.equal((await post(read, c2)).status, 403);
  assert.equal((await post(await cardId(), c2)).status, 204);
  const c3 = await post({ ...consent, reading: false }, c2);
  assert.match(c3.headers.get('set-cookie')!, /Max-Age=0/);
  assert.equal((await post(await cardId(), cookieOf(c3))).status, 403);
});

test('Preview requests do not affect real data, and real routes publish delayed groups only', dry, async ctx => {
  const demo = await GET(new Request(endpoint + '?preview=1'));
  assert.equal((await demo.json()).preview, true);
  const time = ctx.mock.method(Date, 'now', () => now);
  for (let i = 0; i < 3; i++) {
    const c = cookieOf(await post({ ...consent, highlights: true }));
    await post(read, c);
    await post(await cardId(), c);
  }
  const feed = async () => (await GET(new Request(endpoint))).json();
  assert.deepEqual(await feed(), { preview: false, readings: [], highlights: [] });
  time.mock.mockImplementation(() => now + DAY * 2);
  const result = await feed();
  assert.equal(result.readings.length, 1);
  assert.equal(result.highlights.length, 1);
  assert.equal(result.highlights[0].text, first.text);
  assert.equal(result.readings[0].readers, 3);
  assert.equal(JSON.stringify(result).includes('fingerprint'), false);
  assert.equal(JSON.stringify(result).includes('identity'), false);
});

test('recent activity uses only public titles from read totals, newest first, without owner visits or inferred reader counts', () => {
  const recent = recentReadings([
    {day:'2026-12-15', counts:{
      'r:/post/on-deferral':'2', 'r:/post/successful-succession':6,
      'r:/post/the-grammar-of-technology-gablog':4, 'rm:/post/the-grammar-of-technology-gablog':2,
      'r:/post/not-a-real-post':80,'p:/post/originary-hypothesis-as-mobius-strip':32,
      'r:/post/secret?name=private':99,'r:/ask':99
    }},
    {day:'2026-12-16',counts:null},
    {day:'2026-12-17',counts:{'r:/post/on-deferral':1,'r:/post/successful-succession':1,'rm:/post/successful-succession':1}},
  ]);
  assert.deepEqual(recent.map(row => [row.slug, row.day]), [['on-deferral','2026-12-17'], ['successful-succession','2026-12-15']]);
  for (const row of recent) assert.deepEqual(Object.keys(row).sort(), ['day','slug','title']);
});
