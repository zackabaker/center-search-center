import { strict as assert } from 'node:assert';
import test from 'node:test';
import epigraphs from '../src/data/epigraphs.json';
import { dailyIssueLabel, dailyQuote, dailyQuotePath, localDateKey, shiftDate } from '../src/lib/daily-quote';
import { dailyQuoteEmail } from '../src/lib/daily-quote-email';
import { getPublicPosts } from '../src/lib/parser';
import { splitPostParagraphs } from '../src/lib/post-paragraphs';

test('calendar keys advance exactly at local midnight and date shifts handle calendar boundaries', () => {
  assert.equal(localDateKey(new Date(2026, 11, 31, 23, 59, 59)), '2026-12-31');
  assert.equal(localDateKey(new Date(2027, 0, 1, 0)), '2027-01-01');
  assert.equal(shiftDate('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDate('2024-03-01', -1), '2024-02-29');
  assert.equal(shiftDate('2026-03-08', 1), '2026-03-09');
  assert.equal(shiftDate('2026-11-01', 1), '2026-11-02');
  assert.equal(dailyIssueLabel('2026-12-18'), 'December 18, 2026');
  assert.throws(() => dailyQuote('2026-02-29'), RangeError);
  assert.throws(() => dailyQuote('not a date'), RangeError);
});

test('one entire rotation is distinct, deterministic and reversible, including dates before 1970', () => {
  for (const start of ['1900-01-01', '2026-12-18']) {
    const cycle = epigraphs.map((_, i) => dailyQuote(shiftDate(start, i)).text);
    assert.equal(new Set(cycle).size, epigraphs.length);
    assert.equal(dailyQuote(shiftDate(start, epigraphs.length)).text, cycle[0]);
    assert.equal(dailyQuote(shiftDate(start, -1)).text, cycle.at(-1));
  }
});

test('every passage is verbatim in its public paragraph and the email uses that exact anchor', () => {
  const posts = new Map(getPublicPosts().map(post => [post.slug, post]));
  for (let i = 0; i < epigraphs.length; i++) {
    const key = shiftDate('2026-12-18', i);
    const q = dailyQuote(key);
    const post = posts.get(q.slug);
    assert.ok(post);
    assert.match(q.anchor, /^p-\d+$/);
    const paragraph = splitPostParagraphs(post.content)[Number(q.anchor.slice(2)) - 1];
    assert.ok(paragraph.includes(q.text), q.slug);
    const path = dailyQuotePath(q);
    assert.equal(path, `/post/${q.slug}?hl=${q.anchor}#${q.anchor}`);
    const local = dailyQuoteEmail(key, true);
    const proof = dailyQuoteEmail(key);
    assert.ok(local.html.includes('href="' + path + '"'));
    assert.equal(proof.html, local.html.replace('href="/post/', 'href="https://center.study/post/'));
    assert.ok(proof.subject.endsWith(dailyIssueLabel(key)));
    assert.doesNotMatch(proof.html, /<script|<img|<form|<input|mailto:|@import|url\s*\(/i);
    assert.match(proof.html, /@media only screen/);
    if (q.author.includes('&')) assert.ok(proof.html.includes(q.author.replace('&', '&amp;')));
    if (q.slug === 'why-generative-anthropology') assert.equal(q.author, 'Peter Goldman');
  }
});
