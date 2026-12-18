import assert from 'node:assert/strict';
import test from 'node:test';
import { POST } from '../src/app/api/activity/route';
import { deriveSearchOutcomes } from '../src/app/analytics/derive';
import type { SessionView } from '../src/app/analytics/data';
import { actionFor, actionTotals, activityPath, answerBrief, searchActions, timingFor } from '../src/lib/search-events';

test('only known actions and valid completed answer timings survive', () => {
  for (const k of Object.keys(searchActions)) assert.equal(actionFor('ux:' + k), k);
  for (const k of ['ux:constructor', 'ux:__proto__', 'ux:share:other', 'ask', null]) assert.equal(actionFor(k), undefined);
  assert.equal(activityPath('/past-questions?q=private#answer'), '/past-questions');
  assert.equal(timingFor('live', {firstMs: 200, totalMs: 30}), undefined);
  assert.equal(timingFor('history', {firstMs: 2, totalMs: 30}), undefined);
  assert.equal(timingFor('saved', {firstMs: 2, totalMs: 700000}), undefined);
});

test('real activity handler writes a redacted trail and one daily action per reader event', async t => {
  const env = process.env;
  const batches: string[][][] = [];
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(String(url), 'https://kv.invalid/pipeline');
    const batch: string[][] = JSON.parse(String(init.body));
    batches.push(batch);
    return Response.json(batch.map(() => ({ result: 1 })));
  });
  process.env = {...env, centerstudy_KV_REST_API_URL: 'https://kv.invalid', centerstudy_KV_REST_API_TOKEN: 'fake'};
  t.after(() => { process.env = env; });
  async function send(body: Record<string, unknown>, agent = 'Safari') {
    const r = await POST(new Request('http://localhost/api/activity', {
      method: 'POST', headers: { origin: 'http://localhost', 'user-agent': agent },
      body: JSON.stringify({sid: 'abcd1234', path: '/ask/shared/secret?q=secret', ...body}),
    }));
    return (await r.json()).stored;
  }
  assert.equal(await send({ev: 'ux:unknown'}), false);
  assert.equal(await send({ev: 'ux:received'}, 'previewbot'), false);
  assert.equal(batches.length, 0);
  for (const key of Object.keys(searchActions)) {
    assert.equal(await send({ev: 'ux:' + key, question: 'secret', firstMs: 50.7, totalMs: 575}), true);
    const batch = batches.at(-1)!;
    assert.doesNotMatch(JSON.stringify(batch), /secret|search:log/);
    const event = JSON.parse(batch.find(row => row[0] === 'lpush')![2]);
    assert.equal(event.path, '/ask/shared');
    assert.equal(event.ev, 'ux:' + key);
    const fields = batch.filter(row => row[0] === 'hincrby').map(row => row[2]);
    const timed = key === 'live' || key === 'saved';
    assert.equal(event.firstMs, timed ? 51 : undefined);
    assert.deepEqual(fields, (timed ? ['', ':timed', ':firstMs', ':totalMs'] : ['']).map(s => 'ev:ux:' + key + s));
  }
  assert.equal(batches.length, Object.keys(searchActions).length);
  assert.equal(await send({ev: 'ux:history', mine: true}), true);
  assert.ok(!batches.at(-1)!.some(row => row[0] === 'hincrby'));
  assert.equal(await send({}), true);
  assert.ok(batches.at(-1)!.some(row => row[0] === 'hincrby' && row[2] === 'views'));
});

test('delivery totals exclude cache reopens and shares, times are weighted across days', () => {
  const days = [
    {'ev:ux:live': 1, 'ev:ux:live:timed': 1, 'ev:ux:live:firstMs': 3000, 'ev:ux:live:totalMs': 8000},
    {'ev:ux:live': 3, 'ev:ux:live:timed': 3, 'ev:ux:live:firstMs': 5000, 'ev:ux:live:totalMs': 12000,
      'ev:ux:saved': 4, 'ev:ux:cached': 11, 'ev:ux:history': 6, 'ev:ux:more-excerpts': 2, 'ev:ux:link': 3, 'ev:ux:received': 9},
  ];
  const totals = actionTotals(days);
  assert.equal(totals.answers, 8);
  assert.equal(totals.first, 2);
  assert.equal(totals.total, 5);
  assert.equal(actionTotals([]).first, null);
  assert.match(answerBrief(days)[0], /8 answers.*expanded related excerpts 2 times.*6 past answers.*3 links.*9 times.*2.0s/);
  assert.deepEqual(answerBrief([]), []);
});

test('a preview counts as an open and changing modes preserves the keyword search', () => {
  const session: SessionView = {
    id: 'x', kind: 'live', start: 1, end: 5, mins: 0, mine: false, crawler: false, pages: 1,
    texts: 0, searches: 3, badges: [], score: 0, eventsTotal: 4, events: [
      {t: 1, type: 'search', mode: 'keyword', label: 'example'},
      {t: 2, type: 'action', action: 'preview', label: 'Opened a passage'},
      {t: 3, type: 'search', mode: 'keyword', label: 'other'},
      {t: 4, type: 'search', mode: 'ask', label: 'other'},
    ],
  };
  assert.deepEqual(deriveSearchOutcomes([session], 0), {searches: 2, opened: 1, stayed: 1, noClick: []});
});
