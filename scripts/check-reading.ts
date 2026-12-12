// Run with node --import tsx scripts/check-reading.ts after generating the posts cache.
import assert from 'node:assert/strict';
import { advance, DAY, monday } from '../src/lib/reading-cohorts';
import { metrics } from '../src/app/analytics/dashboard/metrics';
import { deriveBeginFunnel } from '../src/app/analytics/derive';
import type { SessionView } from '../src/app/analytics/data';
import { threads, entries, indexed } from '../src/lib/threads';
import { readings, selection } from '../src/lib/source-readings';
import { QUESTIONS } from '../src/lib/ai-citations';
import { sampleUrls } from '../src/lib/index-health';
import sitemap from '../src/app/sitemap';

async function test() {
  const day = monday(20800);
  const a = advance(null, day);
  assert.deepEqual(a.fields, ['active', 'new']);
  assert.deepEqual(advance(a.state, day).fields, []);
  const b = advance(a.state, day + 7);
  assert.deepEqual(b.fields, ['active', 'd7', 'd30', 'w1']);
  assert.deepEqual(advance(b.state, day + 8).fields, []);
  assert.deepEqual(advance(a.state, day + 30).fields, ['active', 'd30', 'w4']);
  assert.deepEqual(advance(a.state, day + 31).fields, ['active', 'w4']);
  const now = day * DAY;
  const s = {
    sid: 'tabx',
    id: 'tabx1',
    start: now - 300000,
    end: now - 1000,
    human: true,
    kind: 'live',
    campaign: 'post-1',
    times: { '/post/test': { secs: 210, depth: 100 } },
    badges: ['returning · 3d'],
    events: ['begin', 'search', 'page', 'page', 'read', 'share', 'save'].map((type, i) => ({
      type,
      t: now - 200000 + 20000 * i,
      label: 'Deferral',
      href: i === 2 ? '/corpus/deferral' : '/post/test',
    })),
  } as SessionView;
  const prior = {
    ...s,
    id: 'tabx0',
    start: now - 10 * DAY,
    end: now - 9 * DAY,
    times: { '/post/test': { secs: 120, depth: 50 } },
    events: [],
  };
  const m = metrics([s, prior, { ...s, mine: true }, { ...s, human: false }, { ...s, crawler: true }], now);
  assert.equal(m.visits, 1);
  assert.equal(m.median, 90);
  assert.equal(m.hours, 90 / 3600);
  assert.equal(m.converted, 1);
  assert.equal(m.concepts[0].reads, 1);
  assert.equal(m.concepts[0].searches, 1);
  assert.equal(m.concepts[0].saves, 1);
  assert.equal(m.campaigns[0].shares, 1);
  assert.equal(deriveBeginFunnel([s]).returned, 0);
  assert.equal(deriveBeginFunnel([s, { ...s, start: now, end: now + 1000, events: [] }]).returned, 1);
  assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, 50);
  const { byId, posts } = threads();
  const normalize = (s: string) => s.replace(/\s+/g, ' ').trim();
  for (const t of byId.values()) {
    assert.equal(t.n, new Set(t.rows.map((p) => p.slug)).size);
    assert.equal(
      t.n,
      [...t.counts.values()].reduce((a, b) => a + b, 0),
    );
    assert.match(t.id, /^[a-z0-9-]+$/);
  }
  for (const r of readings) {
    const item = selection(r.id)!;
    assert.equal(item.quotes.length, r.passages.length);
    for (const id of r.threads) assert.ok(byId.has(id));
    for (const p of item.quotes) assert.ok(normalize(posts.get(p.slug)!.content).includes(p.text));
  }
  const urls = (await sitemap()).map((i) => i.url);
  assert.equal(new Set(urls).size, urls.length);
  for (const id of entries) assert.ok(indexed(id) && urls.includes(`https://center.study/corpus/${id}`));
  for (const path of ['/author/bouvard', '/search', '/corpus/the-center'])
    assert.ok(!urls.includes('https://center.study' + path));
  const sample = sampleUrls(urls, day);
  assert.ok(sample.length <= 18 && sample.some((r) => r.section === 'post'));
  assert.notDeepEqual(sample, sampleUrls(urls, day + 1));
  console.log(
    `Passed metrics, retention, sitemap, AI panel, ${byId.size} threads and ${readings.length} source readings.`,
  );
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
