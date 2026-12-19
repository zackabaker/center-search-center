import { strict as assert } from 'node:assert';
import test from 'node:test';
import { starterSources } from './starter-sources';
import { canReuse, checkAnswer } from '../src/lib/tutor/verify';
import starters from '../tutor/starters.json';
import prepared from '../tutor/answers.json';
import intro from '../src/data/talk-intro.json';
import { answerText } from '../src/lib/answer-record';
import titles from '../src/data/answer-terms.json';
import { answerBrief, timingFor } from '../src/lib/search-events';
import { directory } from '../src/data/guide/concept-directory';
import { answerConcepts, citations, copyText, excerptText, safeArchiveHref, throughQuestion, type Message } from '../src/lib/answer-reading';
import { answerRecord, readSavedAnswers, readHistory, rememberAnswer, toggleSavedAnswer, writeHistory } from '../src/lib/answer-record';
import { preparedAnswer, preparedResponse } from '../src/lib/prepared-answer';
import { getPublicPosts } from '../src/lib/parser';
import { splitPostParagraphs } from '../src/lib/post-paragraphs';
import { explanationHref } from '../src/lib/query-shape';

const posts = new Map(getPublicPosts().map(p => [p.slug, p]));
function checkSources(question: string, text: string) {
  assert.ok(citations(text).length, question);
  const concepts = answerConcepts(question, text);
  assert.ok(concepts.length > 0 && concepts.length <= 3);
  assert.equal(new Set(concepts.map(c => c.slug)).size, concepts.length);
  for (const {slug} of concepts) assert.ok(Object.hasOwn(titles, slug));
  // Check every occurrence, including repeated links to different paragraphs
  // in the same essay, before the visible reading list is deduplicated.
  for (const [, url] of text.matchAll(/\]\(([^)]+)\)/g)) {
    assert.ok(safeArchiveHref(url), url);
    if (url.startsWith('/intro-center-study-zack-baker#')) {
      assert.ok(intro.blocks.some(p => p.kind==='p' && p.id===url.split('#')[1]), url);
      assert.ok(answerText({ question, content:text },'https://center.study').includes('https://center.study'+url));
      continue;
    }
    const post = posts.get(url.slice(6).split(/[?#]/)[0]);
    assert.ok(post, url);
    const anchor = url.split('#p-')[1];
    if (anchor) assert.ok(splitPostParagraphs(post.content)[Number(anchor) - 1], url);
  }
}

test('suggested questions and their older wordings resolve to the same checked, instant answers', async () => {
  assert.equal(new Set(starters.map(s=>s.id)).size,starters.length);
  assert.ok(!starters.some(s => s.id === 'companies'));
  const others = [
    { id:'after-liberalism', q:'What comes after liberalism?', aliases:['what comes after liberalism'] },
    { id:'companies', q:'What kind of company would Center Study build?' },
  ];
  for (const starter of [...starters, ...others]) {
    const answer = prepared.find(a => a.id === starter.id);
    assert.ok(answer);
    assert.equal(answer.q, starter.q);
    checkSources(answer.q, answer.a);
    for (const q of [starter.q,...starter.aliases ?? []]) {
      const found = await preparedAnswer(q);
      assert.equal(found?.kept,starter.id,q);
      assert.equal(found?.text,answer.a,q);
    }
    assert.deepEqual(starterSources(answer.a), answer.sources);
    assert.ok(canReuse(checkAnswer(answer.a)), answer.id);
    const originals = citations(answer.a, answer.sources);
    for (const src of answer.sources) {
      assert.ok(originals.some(item => item.title === src.title), src.title);
      assert.ok(answer.a.includes(src.snippet),src.url);
    }
  }
});

test('real links alone, changed quotes and wrong paragraph anchors cannot pass as grounded answers', () => {
  const a = prepared.find(x => x.id === 'money-and-debt')!;
  const first = a.sources[0];
  assert.throws(() => starterSources(a.a.replace(first.snippet, 'A sentence that never appeared in the original.')), /Inexact quotation/);
  assert.throws(() => starterSources(a.a.replace(first.url, first.url.replace(/#p-\d+$/, '#p-1'))), /Inexact quotation/);
  assert.throws(() => starterSources('An unsupported summary. ['+first.title+']('+first.url+')'));
  assert.equal(canReuse(checkAnswer('An unsupported summary. ['+first.title+']('+first.url+')')), false);
  assert.equal(canReuse(checkAnswer(a.a.replace(first.snippet, 'A sentence that never appeared in the original.'))), false);
});

test('every concept has a grounded preview and links to its own page, with the correct provenance', async () => {
  assert.deepEqual(titles, Object.fromEntries(directory.map(c => [c.slug, c.term])), 'Run scripts/build-answer-index.ts');
  for (const c of directory) {
    assert.equal(explanationHref(c.term,c.slug), '/concepts/'+c.slug+'/explanation');
    const q = 'What does “'+c.term+'” mean in Center Study?';
    const preview = await preparedAnswer(q, { offline:true, concept:c.slug });
    assert.ok(preview?.text.trim(), c.slug);
    assert.ok(preview);
    assert.equal(answerConcepts(q, preview.text)[0].slug, c.slug, c.term);
    const ready = await preparedAnswer(q, { concept:c.slug });
    if (!ready) assert.ok(preview.studyNote, c.term);
    else assert.equal(ready.text, preview.text);
    checkSources(q, preview.text);
  }
});

test('previous turns, deliberate regeneration and loosely related wording bypass saved answers', async () => {
  const q = 'What is an outside option?';
  const hit = await preparedAnswer(q);
  assert.ok(hit);
  const lines = (await preparedResponse(hit).text()).trim().split('\n').map(line => JSON.parse(line));
  assert.equal(lines[0].saved, true);
  assert.match(lines[1].text, /king/i);
  assert.equal(await preparedAnswer(q, { history: [{ role:'user', content:'Earlier' }] }), undefined);
  assert.equal(await preparedAnswer(q, { fresh:true }), undefined);
  assert.equal(await preparedAnswer(q, { concept:'big-man' }), undefined);
  assert.equal(await preparedAnswer('What is an outside option in a trade deal?', { offline:true }), undefined);
  assert.equal(await preparedAnswer('What is a quantum flux sprocket?', { offline:true }), undefined);
});

test('the visible citation list prefers a paragraph and restricts reader-supplied destinations', () => {
  const list = citations('[One](/post/essay) [Two](/post/essay#p-12) [x](https://example.org/) [Three](/post/second?q=two+words)');
  assert.deepEqual(list, [{ title:'Two', href:'/post/essay#p-12' }, { title:'Three', href:'/post/second?q=two+words' }]);
  for (const link of ['//example.org','https://example.org','/post/../../analytics','/api/auth/me','javascript:foo']) assert.equal(safeArchiveHref(link), false);
  assert.ok(safeArchiveHref('/concepts/big-man'));
});

test('revisiting an older question branches from the answer the reader sees', () => {
  const h: Message[] = [
    {role:'user', content:'First'}, {role:'assistant', content:'First source'},
    {role:'user', content:'Second'}, {role:'assistant', content:'Second source'},
  ];
  assert.deepEqual(throughQuestion(h, 'First'), h.slice(0, 2));
  assert.deepEqual(throughQuestion(h, 'Second'), h);
  assert.deepEqual(throughQuestion(h, 'Unrelated'), []);
});

test('My Study bookmarks survive history rotation and deletion without saving other turns', () => {
  const prev = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', { configurable:true, value:{
    getItem:(k:string) => store.get(k) ?? null,
    setItem:(k:string,v:string) => store.set(k,v),
  }});
  try {
    const original = { question:'First', content:'Source text', studyNote:true };
    const unsafe = { ...original, history:['hidden'], user:'hidden' };
    assert.deepEqual(answerRecord(unsafe), original);
    assert.ok(toggleSavedAnswer(unsafe));
    const [saved] = readSavedAnswers();
    assert.deepEqual(saved, {...original, ts:saved.ts});
    for (let i = 0; i < 55; i++) rememberAnswer({ question:String(i), content:'Text' });
    assert.equal(readHistory().length, 50);
    writeHistory([]);
    assert.deepEqual(readSavedAnswers(), [saved]);
    assert.ok(toggleSavedAnswer(saved));
    assert.deepEqual(readSavedAnswers(), []);
    Object.defineProperty(globalThis, 'localStorage', { configurable:true, get(){ throw Error(); } });
    assert.equal(toggleSavedAnswer(saved), false);
    assert.deepEqual(readSavedAnswers(), []);
  } finally {
    if (prev) Object.defineProperty(globalThis, 'localStorage', prev);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});

test('bookmarks and in-depth requests count independently of generation timings', () => {
  assert.equal(timingFor('bookmark-answer',{firstMs:100,totalMs:400}), undefined);
  const [brief] = answerBrief([{ 'ev:ux:bookmark-answer':1, 'ev:ux:in-depth':2 }]);
  assert.match(brief, /saved 1 answer to My Study/);
  assert.match(brief, /requested 2 in-depth answers/);
});

test('copying a passage writes the quotation and citation and reports unavailable clipboards', async () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  let copied = '';
  try {
    const text = excerptText({ slug: 'a-work', anchor: 'p-7', title: 'Example', text: 'An excerpt.' });
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true, value: { clipboard: { writeText: async (value: string) => { copied = value; } } },
    });
    assert.equal(await copyText(text), true);
    assert.equal(copied, '“An excerpt.” — Example\nhttps://center.study/post/a-work#p-7');
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
    assert.equal(await copyText(text), false);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'navigator', previous);
    else Reflect.deleteProperty(globalThis, 'navigator');
  }
});
