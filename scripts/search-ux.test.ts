// Run from the project root with node --require tsx/cjs --test scripts/search-ux.test.ts
import { strict as assert } from 'node:assert';
import test from 'node:test';
import { checkAnswer } from '../src/lib/tutor/verify';
import { directory } from '../src/data/guide/concept-directory';
import { GLOSSARY } from '../src/data/guide/glossary';
import { TERM_TO_CONCEPT_SLUG } from '../src/lib/cs-terms';
import termAnswers from '../tutor/term-answers.json';
import answers from '../tutor/concept-answers.json';
import { CONCEPTS } from '../src/data/guide/concepts';
import { answerForSearch, comparison, explanationHref, explanationTerm, queryShape, searchHref, viewForShape } from '../src/lib/query-shape';
import { getPublicPosts } from '../src/lib/parser';
import { GET } from '../src/app/api/search-index/route';
import { suggestions, type Guide } from '../src/lib/search-guide';
import { locate, decodePins, keyOf } from '../src/lib/passage-context';
import { lexicalPassages } from '../src/lib/lexical-passages';
import { buildSearchEntries, buildWordIndex, searchEntries } from '../src/lib/search-index';

const line = 'every declarative sentence is a ledger';
for (const [view, queries] of Object.entries({
  exact: ['deferral', 'Peter Thiel', 'debt to the center', '“' + line + '”', '"Why is there a center?"',
    'violence AND deferral', 'Girard OR Gans', 'debt NOT money', 'there is no economy but only the debt to the center'],
  similar: [line, 'language defers violence by means of representation'],
  answer: ['what is the origin of money?', 'how does language defer violence', 'what does “the center” mean?',
    'Girard vs Gans', 'Gans vs. Girard', 'compare deferral with mimesis', 'define deferral', 'explain succession'],
})) for (const q of queries) test(view + ' — ' + q, () => {
  assert.equal(viewForShape(queryShape(q)), view);
  assert.equal(searchHref(q).split('?')[0], view === 'answer' ? '/ask' : '/search');
});

test('switches preserve punctuation and explicit choices across reloads', () => {
  for (const q of [line, 'Girard vs. Gans?', '“A & B” OR C', 'deferral']) {
    for (const v of ['exact', 'similar', 'answer'] as const) {
      const url = new URL(searchHref(q, v), 'https://center.study');
      assert.equal(url.searchParams.get('q'), q);
      assert.equal(url.pathname === '/ask' ? 'answer' : url.searchParams.get('view'), v);
    }
  }
  assert.deepEqual(comparison('Girard vs. Gans?'), ['Girard', 'Gans']);
  assert.deepEqual(comparison('Compare debt and credit'), ['debt', 'credit']);
});

const posts = getPublicPosts();
const bySlug = new Map(posts.map(p => [p.slug, p]));
test('each curated passage opens at a real paragraph', async () => {
  const guide: Guide = await (await GET(new Request('http://localhost/api/search-index?scope=guide'))).json();
  for (const c of guide.concepts) {
    for (const [slug, text] of [[c.source, c.quote], [c.passage!.sourceSlug, c.passage!.text]]) {
      const post = bySlug.get(slug)!;
      assert.ok(post, slug);
      const passage = locate({ ...post, author: 'Author' }, { slug, title: post.title, text });
      assert.ok(passage, slug);
      assert.deepEqual(locate({ ...post, author: 'Author' }, decodePins(keyOf(passage))[0]), passage);
    }
  }
});
test('first page excerpts resolve in the archive, including multi-paragraph snippets', () => {
  const entries = buildSearchEntries(posts.filter(p => ['substack','gablog','pdf','book'].includes(p.source)));
  const index = buildWordIndex(entries);
  for (const query of ['deferral','Peter Thiel','money','originary scene','sovereignty',line,'Girard','the juridical','violence AND deferral']) {
    const results = searchEntries(entries, query, index).slice(0, 30);
    assert.ok(results.length);
    for (const {entry, contextSnippet} of results) {
      const post = bySlug.get(entry.slug)!;
      assert.ok(locate({ ...post, author: 'Author' }, { ...entry, query, text: contextSnippet }), query + ' / ' + entry.slug);
    }
  }
});
test('a near quotation leads to its wording without presenting an invented exact quote', () => {
  const [hit] = lexicalPassages(line, 3, true);
  assert.equal(hit.title, 'Debt as Mistakenness');
  assert.match(hit.text, /every declarative sentence is such a ledger/i);
  assert.ok(!hit.text.includes(line));
  const [earlier] = lexicalPassages('sentences as the recording or ledgering of demands', 3, true);
  assert.equal(earlier.title, 'The Sentence as Metric');
  assert.match(earlier.text, /sentences as the recording or ledgering/i);
});
test('pin parsing rejects malformed paths, bounds and duplicates', () => {
  assert.deepEqual(decodePins('../bad~1~0,ok~0~0,ok~1~-1'), []);
  assert.equal(decodePins('a~1~0,a~1~0').length, 1);
  assert.equal(decodePins('a~1~0,b~2~0,c~3~0,d~4~0').length, 3);
  assert.equal(locate({content: 'A paragraph', title: 'demo', author: 'demo'}, { slug:'a', paragraph:2, offset:0 }), null);
});

test('each concept opens an answer with its own seed and searchable term', () => {
  for (const c of CONCEPTS) {
    const url = new URL(explanationHref(c.title, c.slug), 'https://center.study');
    assert.equal(url.pathname, '/ask');
    assert.equal(url.searchParams.get('concept'), c.slug);
    assert.equal(explanationTerm(url.searchParams.get('q')!), c.title);
    assert.ok(c.passages.length);
  }
  assert.equal(explanationTerm('Where does language come from?'), undefined);
  assert.equal(answerForSearch('big man'), explanationHref('big man','big-man'));
  assert.equal(answerForSearch('mimetic crisis'), explanationHref('mimetic crisis'));
  for (const raw of ['what is language?', 'money OR credit', '“quoted phrase”', line]) {
    assert.equal(answerForSearch(raw), searchHref(raw, 'answer'));
  }
});

test('autocomplete distinguishes partial names, explanations, titles and verbatim phrases', async () => {
  const guide: Guide = await (await GET(new Request('http://localhost/api/search-index?scope=guide'))).json();
  const menu = (q: string) => suggestions(q, guide);
  for (const q of ['d', 'de', 'the', 'what', 'money OR debt', '“Big Man”', 'how does language defer violence?']) {
    assert.deepEqual(menu(q), [], q);
  }
  assert.deepEqual(menu('big').slice(0,2).map(x => x.label), ['The Big Man','The Big Scene']);
  for (const q of ['Big Man', 'the big man', 'big-man']) {
    assert.equal(menu(q)[0].href, explanationHref('The Big Man', 'big-man'));
    assert.equal(menu(q)[1].href, '/concepts/big-man');
  }
  assert.equal(menu('the big scene')[0].href, explanationHref('The Big Scene'));
  assert.equal(menu('deferral')[2].kind, 'Essay');
  assert.deepEqual(suggestions('deferral', guide, true).map(s => s.kind), ['AI', 'Concept']);
  assert.equal(menu('big')[2].label, 'Explain big');
  for (const q of ['outside', 'outside opt', 'outside option', 'an outside option', 'unlisted term']) {
    for (const list of [menu(q), suggestions(q, guide, true), suggestions(q)]) {
      assert.equal(list.filter(s => s.kind === 'AI').length, 1, q);
      assert.ok(list.length <= 3);
    }
  }
  assert.equal(menu('outside option')[0].label, 'Explain an outside option');
  assert.equal(menu('outside option')[0].href, explanationHref('outside option'));
  assert.equal(menu('scene')[0].href, explanationHref('Scene'));
  assert.equal(menu('scene')[1].href, '/concepts/scene');
  assert.equal(menu('scene')[1].kind, 'Concept');
  assert.equal(menu('mimetic desire')[1].href, '/concepts/mimesis');
  for (const prefix of ['why does succession', 'why are political']) {
    assert.equal(menu(prefix)[0].kind, 'Question');
    assert.equal(menu(prefix)[0].href, '/oracle/a/succession');
  }
  assert.ok(!menu('what kind of company').some(item => item.href === '/oracle/a/companies'));
  assert.equal(menu('why is deferral')[0].href, '/oracle/a/deferral');
  assert.equal(menu('how can holding back')[0].label, 'Why is deferral generative?');
  assert.ok(menu('the first sign').some(s => s.passage));
  assert.ok(menu('originary').some(s => s.label === 'The Originary Scene'));
  for (const c of CONCEPTS) {
    const options = menu(c.title);
    assert.ok(options.length <= 3);
    assert.equal(new Set(options.map(s => s.href)).size, options.length);
    assert.equal(options[0].href, explanationHref(c.title,c.slug), c.title);
  }
});

test('the saved tutor explanations have valid citations across all concepts', () => {
  for (const concept of CONCEPTS) {
    const answer = answers[concept.slug as keyof typeof answers];
    assert.ok(answer?.a, concept.slug);
    const check = checkAnswer(answer.a);
    assert.ok(check.links > 0, concept.slug);
    assert.deepEqual(check.badLinks, [], concept.slug);
    assert.deepEqual(check.badQuotes, [], concept.slug);
  }
});

test('all old terms and concept names resolve to one entry in Concepts', async () => {
  const guide: Guide = await (await GET(new Request('http://localhost/api/search-index?scope=guide'))).json();
  const slugs = new Set(directory.map(e => e.slug));
  assert.equal(slugs.size, directory.length);
  assert.equal(slugs.size, CONCEPTS.length + GLOSSARY.filter(e => !e.concept).length);
  for (const { term, concept, slug } of GLOSSARY) {
    const dest = concept || slug;
    assert.ok(slugs.has(dest), term);
    const link = TERM_TO_CONCEPT_SLUG[term.toLowerCase()];
    if (link) assert.equal(link, dest, term);
    const list = suggestions(term, guide);
    assert.equal(list[0].kind, 'AI', term);
    assert.equal(list[1].kind, 'Concept', term);
    assert.equal(list[1].href, '/concepts/' + dest, term);
    assert.equal(new Set(list.map(s => s.href)).size, list.length);
  }
});

test('saved term explanations have verified quotations and survive switching views', () => {
  for (const [term, text] of Object.entries(termAnswers)) {
    const check = checkAnswer(text);
    assert.ok(check.links && check.quotes, term);
    assert.deepEqual(check.badLinks, []);
    assert.deepEqual(check.badQuotes, []);
    assert.equal(answerForSearch(term), explanationHref(term));
  }
});
