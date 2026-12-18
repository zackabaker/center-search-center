import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import test from 'node:test';
import {
  bindArchive, loadIdioms, importCandidates, importPassages, ownsLegacyArchive,
  removeIdiom, saveIdiom, syncArchive, uploadedArchive, type Idiom,
} from '../src/lib/idioms';
import { GET, PUT } from '../src/app/api/me/idioms/route';
import { signToken } from '../src/lib/auth';

const first = createHash('sha256').update('archive:member-a').digest('hex');
const second = createHash('sha256').update('archive:member-b').digest('hex');
const hint = 'csc-signed-in=1';
const doc = { cookie: '' };
const cache = new Map<string, string>();
const store = {
  setItem: (key: string, value: string) => cache.set(key, value),
  getItem: (key: string) => cache.get(key) ?? null,
};
function enter(scope = '', legacy = false) {
  doc.cookie = scope ? hint : '';
  bindArchive(scope, legacy);
}
function keep(text: string): Idiom {
  return saveIdiom({ slug: 'on-deferral', title: 'On Deferral', text, anchor: 'p-1', source: 'gablog' });
}

test.beforeEach(() => {
  Object.assign(globalThis, { window: new EventTarget(), localStorage: store, document: doc });
  cache.clear();
  enter();
});

test('Signing out and switching accounts never exposes or imports the previous archive', () => {
  const guest = keep('a guest selection');
  enter(first);
  assert.deepEqual(loadIdioms(), []);
  const a = keep('a member selection');
  uploadedArchive(first, [a]);
  enter();
  assert.deepEqual(loadIdioms(), [guest]);
  enter(second);
  assert.deepEqual(loadIdioms(), []);
  assert.deepEqual(importCandidates().flatMap(x => x.rows), [guest]);
  assert.equal(syncArchive(second, []), undefined);
  const b = keep('another member selection');
  enter(first);
  assert.deepEqual(loadIdioms(), [a]);
  assert.equal(syncArchive(second, []), undefined);
  enter(second);
  assert.deepEqual(loadIdioms(), [b]);
});

test('Guest import requires explicit action for the current account, preserves originals and deduplicates', () => {
  const guest = keep('a passage before signing in');
  enter(first);
  assert.deepEqual(syncArchive(first, []), undefined);
  const [group] = importCandidates();
  enter(second);
  assert.equal(importPassages(group), false);
  assert.deepEqual(loadIdioms(), []);
  enter(first);
  assert.ok(importPassages(group));
  assert.deepEqual(syncArchive(first, []), [guest]);
  assert.deepEqual(importCandidates(), []);
  enter();
  assert.deepEqual(loadIdioms(), [guest]);
});

test('Known legacy owner is enforced and ownerless legacy selections remain quarantined', async () => {
  const old = keep('earlier browser selection');
  cache.clear();
  store.setItem('csc-idioms', JSON.stringify([old]));
  store.setItem('csc-idioms-owner', 'member-a');
  assert.deepEqual(importCandidates(), []);
  assert.equal(await ownsLegacyArchive(second), false);
  enter(second);
  assert.deepEqual(importCandidates(), []);
  enter(first, await ownsLegacyArchive(first));
  assert.deepEqual(importCandidates().flatMap(c => c.rows), [old]);
  assert.deepEqual(loadIdioms(), []);
  cache.delete('csc-idioms-owner');
  enter();
  assert.deepEqual(loadIdioms(), []);
  const [group] = importCandidates();
  assert.equal(group.source, 'legacy');
  assert.ok(importPassages(group));
  assert.deepEqual(loadIdioms(), [old]);
  assert.equal(store.getItem('csc-idioms'), JSON.stringify([old]));
});

test('Signed-in hint alone cannot open the guest archive or a member namespace', () => {
  keep('guest');
  doc.cookie = hint;
  assert.deepEqual(loadIdioms(), []);
  keep('unverified');
  assert.deepEqual(loadIdioms(), []);
  enter();
  assert.deepEqual(loadIdioms().map(x => x.text), ['guest']);
});

test('Local edits survive an interrupted upload and a deletion concurrent with save', () => {
  enter(first);
  const a = keep('unsynced A');
  const b = keep('unsynced B');
  const pending = syncArchive(first, [])!;
  assert.deepEqual(pending, [b, a]);
  removeIdiom(a.id);
  uploadedArchive(first, pending);
  enter();
  enter(first);
  assert.deepEqual(syncArchive(first, pending), [b]);
  uploadedArchive(first, [b]);
  assert.equal(syncArchive(first, []), undefined);
  assert.deepEqual(loadIdioms(), []);
});

test('Account API rejects stale or missing owner scopes, including across a sign-out in another tab', async () => {
  // Isolated in-memory accounts. No deployment secrets, OAuth or storage connections.
  const prior = process.env;
  process.env = { NODE_ENV: 'test', GOOGLE_CLIENT_ID: 'mock', GOOGLE_CLIENT_SECRET: 'mock', AUTH_SECRET: 'local-test-only' };
  try {
    const origin = 'http://127.0.0.1:3100';
    const url = origin + '/api/me/idioms';
    function headers(sub: string) {
      const session = signToken({ sub, exp: Math.floor(Date.now() / 1000) + 120 });
      return { cookie: 'csc-session=' + session, origin };
    }
    const row = keep('test citation');
    const get = async (sub: string) => (await GET(new Request(url, { headers: headers(sub) }))).json();
    const put = (sub: string, scope: string) => PUT(new Request(url, {
      method: 'PUT', headers: { ...headers(sub), 'x-archive-scope': scope },
      body: JSON.stringify({ idioms: [row] }),
    }));
    assert.equal((await get('member-a')).scope, first);
    assert.equal((await put('member-a', first)).status, 200);
    assert.equal((await put('member-b', first)).status, 409);
    assert.equal((await put('member-b', '')).status, 409);
    assert.deepEqual((await get('member-b')).idioms, []);
    assert.deepEqual((await get('member-a')).idioms, [row]);
  } finally { process.env = prior; }
});
