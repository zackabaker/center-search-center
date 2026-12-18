import { strict as assert } from 'node:assert';
import test from 'node:test';
import type { Redis } from '@upstash/redis';
import { answerRecord, answerText, readHistory, rememberAnswer, writeHistory } from '../src/lib/answer-record';
import { findSearchAnswer } from '../src/lib/tutor/archive';

test('a share contains one answer, citation and question only', () => {
  const single = { question: 'What is an outside option?', content: 'See [Options](/post/options-on-succession#p-3)' };
  assert.deepEqual(answerRecord({ ...single, history: ['other question'], user: 'reader', model: 'model' }), single);
  assert.equal(answerRecord({ ...single, content: '  ' }), null);
  assert.equal(answerRecord({ ...single, question: 'a'.repeat(4001) }), null);
  assert.equal(answerRecord({ ...single, content: 'a'.repeat(60001) }), null);
  assert.ok(answerText(single, 'https://center.study').includes('https://center.study/post/options-on-succession#p-3'));
});

test('history migrates successful cached answers, keeps 50, deduplicates, clears and handles disabled storage', () => {
  const data = new Map<string, string>();
  const prev = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => data.set(k, v),
  } });
  try {
    data.set('csc-ask-cache', JSON.stringify([
      { question: 'first', answer: { content: 'saved' }, ts: Date.now() },
      { question: 'expired', answer: { content: 'old' }, ts: 1 },
      { question: 'partial', answer: { content: 'part', truncated: true }, ts: Date.now() },
    ]));
    assert.deepEqual(readHistory().map(e => e.question), ['first']);
    for (let i = 0; i < 55; ++i) rememberAnswer({ question: 'Q' + i, content: 'answer' });
    rememberAnswer({ question: 'Q54', content: 'answer' });
    assert.equal(readHistory().length, 50);
    assert.equal(readHistory()[49].question, 'Q5');
    rememberAnswer({ question: 'Q54', content: 'new version' });
    assert.equal(readHistory()[1].content, 'answer');
    writeHistory([]);
    assert.deepEqual(readHistory(), []);
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => { throw Error('unavailable'); } });
    assert.deepEqual(readHistory(), []);
    assert.doesNotThrow(() => rememberAnswer({ question: 'Q', content: 'A' }));
  } finally {
    if (prev) Object.defineProperty(globalThis, 'localStorage', prev);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});

test('exact full and brief answers skip the embedding service, misses call it once', async () => {
  for (const hit of ['tutor:archive', 'tutor:archive:brief', 'neither']) {
    let calls = 0;
    const kv = { hget: async (key: string) => key === hit ? { a: 'saved' } : null } as unknown as Redis;
    const answer = await findSearchAnswer(kv, 'What is a scene?', async () => { calls++; return null; });
    assert.equal(answer?.a, hit === 'neither' ? undefined : 'saved');
    assert.equal(calls, hit === 'neither' ? 1 : 0);
  }
});
