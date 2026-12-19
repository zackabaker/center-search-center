import test from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest, type NextFetchEvent } from 'next/server';
import { proxy } from '../src/proxy';
import { aiAgentKind, assistantTarget, automationFamily, mcpClient } from '../src/lib/ai-agents';
import { accessStats, accessTotal, summarizeAccess } from '../src/app/analytics/ai/access';
import { classifySearches } from '../src/app/analytics/search-visits';
import { POST } from '../src/app/api/search-log/route';
import { POST as activity } from '../src/app/api/activity/route';
import { POST as convert } from '../src/app/api/convert/route';
import { POST as view } from '../src/app/api/view/route';

test('client families are coarse claims, never inferred from an ordinary browser', () => {
  for (const ua of [null, 'Mozilla/5.0 (Cubot Android)', 'Safari', 'unknown']) assert.equal(automationFamily(ua), undefined);
  assert.equal(automationFamily('Mozilla/5.0 ChatGPT-User/1.0'), 'ChatGPT-User');
  assert.equal(automationFamily('HeadlessChrome'), 'Browser automation');
  assert.equal(automationFamily('Googlebot'), 'Google crawler');
  assert.equal(automationFamily('Twitterbot'), 'Link preview');
  assert.equal(aiAgentKind('Claude-User'), 'live');
  assert.equal(aiAgentKind('OAI-SearchBot'), 'search');
  assert.equal(aiAgentKind('GPTBot'), 'training');
  assert.equal(mcpClient('claude-desktop'), 'Claude');
  assert.equal(mcpClient('mcp-live-check/1.0'), 'mcp-live-check');
  assert.equal(mcpClient('private device name'), 'Unnamed program');
});

test('recent assistant targets exclude private paths, query strings and share links', () => {
  for (const p of ['/analytics', '/ask?q=secret', '/ask/shared/private', '/api/auth/me', '/my-study']) {
    assert.equal(assistantTarget(p), undefined);
  }
  for (const p of ['/concepts/deferral', '/api/corpus/example', '/post/one', '/ask']) assert.equal(assistantTarget(p), p);
});

test('a URL alone proves neither automation nor reader input', () => {
  const row = {mode:'ask', via:'url' as const, q:'What does “Central Authority” mean in Center Study?', t:500, mine:false, sid:'abc1', auto:false};
  const [unknown, agent, reader] = classifySearches([row, {...row, agent:'Claude-User', input:true}, {...row, input:true}], []);
  assert.ok(!unknown.automated && !unknown.reader);
  assert.equal(unknown.term, 'Central Authority');
  assert.ok(agent.automated && !agent.reader);
  assert.ok(reader.reader);
});

test('complete weeks exclude today, probes, checks, handshakes and duplicate error counts', () => {
  const days = Array.from({length:30}, (_, i) => String(i));
  const bots: unknown[] = days.map(() => null);
  const calls: unknown[] = days.map(() => null);
  bots[0] = {'ChatGPT-User':100};
  bots[1] = {'Claude-User':'3', 'GPTBot':200, 'OAI-SearchBot':300, probe:5};
  bots[7] = {'ChatGPT-User':5};
  bots[8] = {'ChatGPT-User':7};
  calls[1] = {'initialize|Claude':4,'read_text|mcp-live-check':5,'failed|mcp-live-check':1,'search_archive|Claude':2,'failed|Claude':1};
  const result = summarizeAccess(days, bots, calls, [30, 1])!;
  assert.equal(result.checks, 5);
  assert.deepEqual(result.starts, [['Claude',4]]);
  assert.deepEqual(result.clients, [['Claude',2]]);
  assert.deepEqual(result.tools, [['search_archive',2]]);
  assert.equal(accessTotal(result.daily, 'failed'), 1);
  assert.equal(accessTotal(result.daily, 'index'), 300);
  assert.equal(accessTotal(result.daily, 'bulk'), 200);
  assert.equal(accessTotal(result.daily, 'assistant'), 103);
  assert.deepEqual(accessStats(result.daily).map(s => [s.cur,s.prev]), [[8,7],[2,0],[1,0]]);
  const at = (today: string) => result.daily.map((row, i) => ({
    ...row, day: new Date(Date.parse(today) - i * 86400000).toISOString().slice(0, 10),
  }));
  assert.equal(accessStats(at('2026-12-19'))[1].coverage, 'Tracking since Dec 17');
  assert.equal(accessStats(at('2026-12-31'))[1].coverage, undefined);
  assert.equal(summarizeAccess(days, [], [], []), null);
});

test('a declared agent only reaches the private search log and per-family count', async t => {
  const env = process.env;
  process.env = {...env, STUDY_KEY:'localtest', centerstudy_KV_REST_API_URL:'https://kv.invalid', centerstudy_KV_REST_API_TOKEN:'fake'};
  t.after(() => { process.env = env; });
  const batches: string[][][] = [];
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(String(url), 'https://kv.invalid/pipeline');
    const batch: string[][] = JSON.parse(String(init.body));
    batches.push(batch);
    return Response.json(batch.map(() => ({ result: 1 })));
  });
  const req = (ua: string) => new Request('http://localhost/api/search-log', {
    method: 'POST', headers: {origin:'http://localhost', 'user-agent':ua},
    body: JSON.stringify({q:'deferral', mode:'ask', sid:'abc123', h:1, via:'url', agent:'forged', event:'read', path:'/ask', slug:'example'}),
  });
  for (const handler of [activity, convert, view]) await handler(req('Claude-User'));
  assert.equal(batches.length, 0);
  assert.ok((await (await POST(req('ChatGPT-User/1.0 private-detail'))).json()).stored);
  const commands = batches.at(-1)!;
  const entry = JSON.parse(commands.find(c => c[0] === 'lpush')![2]);
  assert.equal(entry.agent, 'ChatGPT-User');
  assert.equal(entry.via, 'url');
  assert.equal(entry.h, undefined);
  assert.doesNotMatch(JSON.stringify(commands), /private-detail|forged|search:terms|search:total/);
  assert.ok(commands.some(c => c[2] === 'automation:ChatGPT-User'));
  await POST(req('Mozilla/5.0'));
  const normal = batches.at(-1)!;
  assert.ok(normal.some(c => c[1] === 'search:terms'));
  assert.doesNotMatch(JSON.stringify(normal), /forged|automation:/);

  const hit = async (path:string, ua:string, cookie = '') => {
    const tasks: Promise<unknown>[] = [];
    const start = batches.length;
    proxy(new NextRequest('https://center.study' + path, { headers: {'user-agent': ua, cookie} }),
      {waitUntil(p:Promise<unknown>) {tasks.push(p);}} as NextFetchEvent);
    await Promise.all(tasks);
    return batches.slice(start).flat();
  };
  assert.equal((await hit('/concepts/deferral','Claude-User','csc-study=localtest')).length, 0);
  assert.equal((await hit('/mcp','ChatGPT-User')).length, 0);
  assert.equal((await hit('/ask?_probe=1','Claude-User')).length, 0);
  const fetches = await hit('/post/one?q=private','Claude-User/1.0');
  assert.equal(fetches.filter(c => c[0]==='lpush' && c[1]==='assistant:recent').length, 1);
  assert.doesNotMatch(JSON.stringify(fetches), /private/);
  assert.doesNotMatch(JSON.stringify(await hit('/concepts/deferral','GPTBot')), /assistant:recent/);
  assert.equal((await hit('/ask/shared/secret','ChatGPT-User')).length, 0);
  const named = await hit('/ask?concept=deferral&q=secret', 'ChatGPT-User');
  assert.match(JSON.stringify(named), /Deferral/);
  assert.doesNotMatch(JSON.stringify(named), /secret/);
  assert.doesNotMatch(JSON.stringify(await hit('/ask?concept=secret','Claude-User')), /secret/);
});
