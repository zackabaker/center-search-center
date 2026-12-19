import { strict as assert } from 'node:assert';
import test from 'node:test';
import { directory } from '../src/data/guide/concept-directory';
import { conceptNotes } from '../src/data/guide/concept-notes';
import { conceptCues } from '../src/data/guide/concept-cues';
import { getConceptArticle } from '../src/lib/concept-article';
import { getPublicPosts } from '../src/lib/parser';
import { splitPostParagraphs } from '../src/lib/post-paragraphs';
import { conceptSlugForTitle, explanationHref } from '../src/lib/query-shape';

const posts = new Map(getPublicPosts().map(p => [p.slug, p]));
const slugs = new Set(directory.map(e => e.slug));

test('each directory entry has its own complete set of study notes and reading cues', () => {
  assert.ok(slugs.size >= 135);
  assert.deepEqual(new Set(Object.keys(conceptNotes)), slugs);
  assert.deepEqual(new Set(Object.keys(conceptCues)), slugs);
  const unique = new Set<string>();
  for (const slug of slugs) {
    const { intro, example, stakes } = conceptNotes[slug];
    const cues = Object.values(conceptCues[slug]);
    assert.equal(cues.length, 2, slug);
    for (const text of [intro, example, stakes, ...cues]) {
      assert.doesNotMatch(text, /\b(?:Katz|Bouvard|Gans|you|your|yours)\b/i, slug);
      assert.ok(text.trim().length > 20, slug);
      assert.ok(!unique.has(text), slug + ' repeats ' + text);
      assert.ok(text.split(/\s+/).length <= 55, slug);
      unique.add(text);
    }
  }
  assert.equal(getConceptArticle('constructor'), undefined);
});

test('every source and related term resolves, down to the text of each linked paragraph', () => {
  for (const { slug, term } of directory) {
    const article = getConceptArticle(slug);
    assert.ok(article, slug);
    assert.equal(article.term, term);
    assert.ok(article.passages.length, slug);
    assert.ok(article.related.length >= 2, slug);
    for (const item of article.related) {
      assert.notEqual(item.slug, slug);
      assert.ok(slugs.has(item.slug), slug);
    }
    assert.equal(article.essential.length, 2, slug);
    assert.equal(article.essential[0].url, article.definition.url, slug);
    assert.notEqual(article.essential[0].slug, article.essential[1].slug, slug);
    for (const group of [article, ...article.aliases]) {
      for (const reading of group.readings) assert.ok(posts.has(reading.slug), reading.title);
      for (const passage of [group.definition, ...group.passages]) {
        const post = posts.get(passage.slug);
        assert.ok(post, passage.slug);
        assert.equal(passage.title, post.title);
        if (post.author) assert.equal(passage.author, post.author.trim());
        const anchor = Number(passage.url.split('#p-')[1]);
        assert.equal(passage.url, '/post/' + post.slug + '#p-' + anchor);
        const paragraph = splitPostParagraphs(post.content)[anchor - 1];
        assert.ok(passage.text.length > 0 && paragraph?.includes(passage.text), slug + ' ' + passage.url);
      }
    }
    const href = explanationHref(term, conceptSlugForTitle(term));
    assert.equal(href, '/concepts/'+slug+'/explanation', slug);
  }
});

test('outside option leads with the replacement, then traces the constraint on a king', () => {
  const article = getConceptArticle('outside-option')!;
  assert.equal(article.definition.url, '/post/originary-debt-credit-succession#p-1');
  assert.match(article.definition.text, /replacement to the king/);
  assert.equal(article.essential[1].url, '/post/the-problem-of-obedience-revisited#p-7');
  assert.equal(article.passages.find(p => p.slug === 'designing-idioms-for-data-treatment')?.url,
    '/post/designing-idioms-for-data-treatment#p-11');
  assert.ok(article.related.some(c => c.slug === 'succession'));
});
