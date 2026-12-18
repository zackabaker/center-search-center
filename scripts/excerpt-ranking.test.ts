import { strict as assert } from 'node:assert';
import test from 'node:test';
import { embedQuery } from '../src/lib/embed';
import { lexicalPassages } from '../src/lib/lexical-passages';
import { getPublicPosts } from '../src/lib/parser';
import { splitPostParagraphs } from '../src/lib/post-paragraphs';
import { queryShape } from '../src/lib/query-shape';
import { rankPassages } from '../src/lib/ranked-passages';
import { semanticAvailable, semanticChunks } from '../src/lib/semantic';
import { locate } from '../src/lib/passage-context';

const posts = new Map(getPublicPosts().map(p => [p.slug, p]));
const outside = 'What is an outside option?';

test('the matched paragraph can be the second paragraph of a high-scoring chunk', () => {
  const post = posts.get('designing-idioms-for-data-treatment')!;
  const paras = splitPostParagraphs(post.content);
  const chunk = { ...post, text: paras.slice(9, 11).join('\n\n'), score: 0.99 };
  const results = rankPassages(outside, [chunk], [], undefined, true);
  const hit = results.find(r => r.slug === post.slug);
  assert.equal(hit?.anchor, 'p-11');
  assert.match(hit.text, /outside option/i);
  assert.ok(!hit.text.includes('market society'));
  assert.equal(rankPassages(outside, [chunk], [], new Set(['book']), true).length, 0);
});

test('archive references still work without a model, and no weak substitute is required', () => {
  const [first] = rankPassages(outside, [], [], undefined, true);
  assert.equal(first.slug, 'originary-debt-credit-succession');
  assert.equal(first.anchor, 'p-1');
  assert.match(first.text, /replacement to the king/i);
  assert.deepEqual(rankPassages('What is a quantum flux sprocket?', [], [], undefined, true), []);
});

// Real corpus and the local embedding model. Check for evidence in the
// excerpt a person actually sees, not in the title, context or model input.
// These checks catch regressions. They cannot judge the whole explanation.
const questions: [string, ...RegExp[]][] = [
  [outside, /outside option/i, /replacement to the king/i],
  ['What is the originary scene?', /originary scene/i, /transition/i],
  ['What does deferral mean?', /deferral/i, /delay|postpone|prevent/i],
  ['Explain the Big Man', /big man/i, /gift/i],
  ['What is the center?', /center/i, /joint attention|sign/i],
  ['What is an aborted gesture of appropriation?', /aborted gesture/i, /sign/i],
  ['What does mimesis mean?', /imitat/i],
  ['What is the originary hypothesis?', /originary hypothesis/i, /mimetic/i],
  ['What is sparagmos?', /sparagmos/i, /tearing/i],
  ['What is mimetic desire?', /mimetic desire/i, /conflict|imitat/i],
  ['Define sovereignty', /sovereign/i, /power|ruler/i],
  ['What is an ostensive?', /ostensive/i, /sign/i],
  ['What is the outside spread?', /outside spread/i, /lender of last resort/i],
  ['What is the difference between an outside option and an inside option?', /outside option/i, /inside option/i],
  ['Compare the imperative and the declarative', /imperative/i, /declarative/i],
  ["What's the difference between ethics and morality?", /ethics/i, /morality/i],
  ['How does resentment relate to the sacred?', /resentment/i, /sacred/i],
  ['How does language defer violence?', /language/i, /violence/i],
  ['Why is all debt owed to the center?', /debt/i, /center/i],
  ['What is the relationship between credit and succession?', /credit/i, /succession/i],
  ['How does the Big Man emerge?', /big man/i, /gift/i],
  ['How is the first sign created?', /sign/i, /attention|violence/i],
  ["Why do we imitate other people's desires?", /imitat|mimesis/i, /desire/i],
  ['How does shared attention prevent conflict?', /(?:shared|joint) attention/i, /violen|conflict|rival/i],
  ['every declarative sentence is a ledger', /sentence/i, /ledger/i],
  ['tears in the social fabric', /tears/i, /fabric/i],
  ['outside option', /replacement to the king/i],
  ['Tell me about deferral', /deferral/i],
  ['What is nomos?', /nomos/i, /land/i],
  ['What is the sacred?', /sacred/i],
  ['What is the meaning of meaning?', /meaning/i],
  ['How does the center hold a community together?', /center/i, /community/i],
  ['What is the difference between the ostensive and the imperative?', /ostensive/i, /imperative/i],
  ['What does Katz mean by the Big Man?', /big man/i, /gift/i],
  ['What is a mimetic crisis?', /mimetic crisis/i],
  ['Tell me about the originary sign', /originary sign/i],
  ['What is the difference between resentment and desire?', /resentment/i, /desire/i],
  ['What is the role of the center in language?', /center/i, /language/i],
  ['How does the imperative become a declarative?', /imperative/i, /declarative/i],
  ['What does “scene” mean in Center Study?', /scene/i],
  ['What are semantic primes?', /semantic primes/i, /language/i],
  ['What is victimary thinking?', /victimary thinking/i],
  ['What is the relationship between debt and credit?', /debt/i, /credit/i],
  ['How is language related to violence?', /language/i, /violence/i],
  ['How does an outside option limit the king?', /outside option/i, /king/i],
  ['What is the relationship between money and sovereignty?', /money/i, /sovereign/i],
  ['Why is the sacred at the center?', /sacred/i, /center/i],
  ['Where did the first word come from?', /first word/i, /sign|gesture|language/i],
  ['What is an outside option in Center Study?', /replacement to the king/i],
  ['What is the difference between the outside spread and the outside option?', /outside spread/i, /outside option/i],
  ['What is a quantum flux sprocket?'],
  ['How do I reset the password on my Wi-Fi router?'],
  ['Who was the winner of the 2025 NBA finals?'],
  ['How do you fix a dishwasher that will not drain?'],
];

for (const [q, ...evidence] of questions) test(q, { skip: !semanticAvailable() && 'Requires the built archive vectors' }, async () => {
  const vec = await embedQuery(q);
  assert.ok(vec);
  const lexical = lexicalPassages(q, 3, queryShape(q) === 'sentence');
  const results = rankPassages(q, semanticChunks(vec, 64), lexical, undefined, true);
  if (!evidence.length) return assert.deepEqual(results, []);
  assert.ok(results.length);
  for (const pattern of evidence) assert.match(results[0].text.replace(/\s+/g, ' '), pattern);
  assert.equal(new Set(results.map(r => r.title)).size, results.length);
  for (const hit of results) {
    const post = posts.get(hit.slug)!;
    const paragraph = Number(hit.anchor.slice(2));
    assert.ok(splitPostParagraphs(post.content)[paragraph - 1].includes(hit.text), hit.slug + '#' + hit.anchor);
    assert.equal(locate({ ...post, author: '' }, hit)?.paragraph, paragraph);
  }
});
