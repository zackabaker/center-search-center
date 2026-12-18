import test from 'node:test';
import { strict as assert } from 'node:assert';
import { POST } from '../src/app/api/reading-context/route';
import { directory } from '../src/data/guide/concept-directory';
import { getConceptArticle } from '../src/lib/concept-article';
import { readingContext } from '../src/lib/reader-context';
import { getPublicPosts, getPostBySlug } from '../src/lib/parser';
import { splitPostParagraphs } from '../src/lib/post-paragraphs';
import { passageMessage, readPassageAnswer } from '../src/lib/reader-answer';
import { POSITIONS_KEY, loadPositions, savePosition, resumeHref, resumeFromLocation } from '../src/lib/reading-position';

const slug = 'originary-debt-credit-succession';
const text = 'outside option';
const anchor = 'p-1';

test('an explanation starts with the selected passage and adds a different, addressable text', () => {
  const result = readingContext(slug, anchor, text);
  assert.ok(result);
  assert.equal(result.topics[0].slug, 'outside-option');
  assert.match(result.context, /replacement to the king/);
  assert.equal(result.other?.href, '/post/the-problem-of-obedience-revisited#p-7');
  assert.match(result.other.text, /any king knows he can be replaced/);
  const followup = readingContext(slug, anchor, text, 'How does succession relate to this?');
  assert.equal(followup?.topics[0].slug, 'succession');
  assert.equal(followup?.topics[1].slug, 'outside-option');
  assert.equal(followup?.context, result.context);
});

test('a partial definition can recover its surrounding concept without inventing a direct match', () => {
  const notes = readingContext(slug, anchor, 'possible replacement to the king');
  assert.equal(notes?.nearby, true);
  assert.equal(notes?.topics[0].slug, 'outside-option');
  assert.match(notes?.other?.text || '', /outside option/i);
  const exact = readingContext(slug, anchor, 'lender of last resort');
  assert.match(exact?.other?.text || '', /lender of last resort/i);
});

test('reading context accepts cross-paragraph selections and rejects stale or fabricated context', () => {
  const paragraphs = splitPostParagraphs(getPostBySlug(slug)!.content);
  const selection = paragraphs[0].slice(-80) + '\n\n' + paragraphs[1].slice(0, 60);
  const context = readingContext(slug, anchor, selection);
  assert.ok(context?.context.includes(selection.replace(/\s+/g, ' ')));
  assert.equal(readingContext(slug, 'p-0', text), null);
  assert.equal(readingContext(slug, 'p-999999', text), null);
  assert.equal(readingContext('missing-article', anchor, text), null);
  assert.equal(readingContext(slug, anchor, 'outside option in a fabricated passage'), null);
});

const corpus = getPublicPosts();
for (const phrase of ['deferral', 'mimesis', 'originary scene', 'aborted gesture of appropriation', 'debt', 'the Big Man',
  'the center', 'outside option', 'idiomclining', 'firstness', 'authority', 'succession', 'semantic primes', 'ostensive']) {
  test('editorial and passage lookup for ' + phrase, () => {
    const post = corpus.find(p => p.content.includes(phrase))!;
    const index = splitPostParagraphs(post.content).findIndex(p => p.includes(phrase));
    const result = readingContext(post.slug, 'p-' + (index + 1), phrase);
    assert.ok(result);
    assert.ok(result.topics.length > 0);
    assert.ok(result.other);
    const m = result.other.href.match(/^\/post\/([\w-]+)#p-(\d+)$/)!;
    assert.ok(m);
    assert.notEqual(m[1], post.slug);
    const paragraph = splitPostParagraphs(getPostBySlug(m[1])!.content)[Number(m[2]) - 1];
    assert.ok(paragraph.includes(result.other.text));
  });
}

test('each concept’s selected lead quotation recovers its concept, including shared definitions', () => {
  for (const row of directory) {
    const lead = getConceptArticle(row.slug)?.definition;
    assert.ok(lead, row.slug);
    const result = readingContext(lead.slug, lead.url.split('#')[1], lead.text.slice(0, 400));
    assert.ok(result?.topics.some(topic => topic.slug === row.slug), row.slug);
    if (result.other) {
      const m = result.other.href.match(/^\/post\/([\w-]+)#p-(\d+)$/)!;
      assert.ok(m, row.slug);
      assert.notEqual(m[1], lead.slug);
      const paragraphs = splitPostParagraphs(getPostBySlug(m[1])!.content);
      assert.ok(paragraphs[Number(m[2]) - 1].includes(result.other.text), row.slug);
    }
  }
});

test('the context API enforces source and size constraints without sending selections to a model', async () => {
  const post = (data: object, origin = 'http://localhost') => POST(new Request('http://localhost/api/reading-context', {
    method: 'POST', headers: { origin, 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  }));
  const valid = { slug, anchor, text };
  const ok = await post(valid);
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('Cache-Control'), 'no-store');
  assert.equal((await ok.json()).topics[0].slug, 'outside-option');
  assert.equal((await post(valid, 'https://offsite.invalid')).status, 403);
  assert.equal((await post({ ...valid, text: 'a'.repeat(2001) })).status, 400);
  assert.equal((await post({ ...valid, anchor: 'p-0' })).status, 404);
});

test('AI request preserves the question, selection and paragraph citation within the tutor limit', () => {
  const href = '/post/' + slug + '#' + anchor;
  const message = passageMessage('Essay', href, text.repeat(500), 'context'.repeat(600), 'Specify the difference?');
  assert.ok(message.includes(href));
  assert.ok(message.includes('Specify the difference?'));
  assert.ok(message.includes(text));
  assert.ok(message.length <= 4000);
});

test('reader answers preserve streamed Unicode and require a complete reply', async () => {
  function body(input: string) {
    return new ReadableStream<Uint8Array>({
      start(controller) {
        for (const byte of new TextEncoder().encode(input)) controller.enqueue(Uint8Array.of(byte));
        controller.close();
      },
    });
  }
  const fragments: string[] = [];
  const output = await readPassageAnswer(body('{"text":"“word”"}\n{"text":" → sign"}\n{"check":{}}'), part => fragments.push(part));
  assert.deepEqual(fragments, ['“word”', '“word” → sign']);
  assert.equal(output, '“word” → sign');
  await assert.rejects(readPassageAnswer(body('{"text":"partial"}'), () => {}));
  await assert.rejects(readPassageAnswer(body('{"text":"unsupported"}\n{"check":{"badLinks":["/post/missing"]}}'), () => {}), /Unverified source/);
  await assert.rejects(readPassageAnswer(body('{"text":"unsupported"}\n{"check":{"badQuotes":[{}]}}'), () => {}), /Unverified source/);
  await assert.rejects(readPassageAnswer(body('{"truncated":true}\n{"check":{}}'), () => {}));
});

test('reading memory is bounded and device-local, with explicit resume and citation precedence', () => {
  const store = new Map();
  let y: number | undefined;
  const location = { href: '' };
  const globals = {
    localStorage: { getItem: (key: string) => store.get(key), setItem: (key: string, value: string) => store.set(key, value) },
    document: { getElementById: (id: string) => id === anchor ? { getBoundingClientRect: () => ({ top: 120, height: 1200 }) } : null },
    window: { dispatchEvent: () => {}, location, innerHeight: 1000, scrollBy: ({ top }: { top: number }) => { y = top; } },
  };
  const snapshot = Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  for (const [k, value] of Object.entries(globals)) Object.defineProperty(globalThis, k, { configurable: true, value });
  try {
    const pos = { slug, title: 'Essay', anchor, percent: 35, offset: .5, updatedAt: 120 };
    store.set(POSITIONS_KEY, '[{"slug":"<invalid>"}]');
    assert.deepEqual(loadPositions(), []);
    for (let i = 0; i < 100; i++) savePosition({ ...pos, slug: 'post-' + i, updatedAt: i });
    savePosition({ ...pos, percent: 10 });
    savePosition(pos);
    assert.equal(loadPositions().length, 80);
    assert.deepEqual(loadPositions()[0], pos);
    assert.equal(loadPositions().filter(p => p.slug === slug).length, 1);
    location.href = 'https://center.study/post/' + slug + '#p-1';
    assert.equal(resumeFromLocation(), false);
    location.href = 'https://center.study/post/' + slug + '?hl=p-1&resume=p-1';
    assert.equal(resumeFromLocation(), false);
    location.href = 'https://center.study/post/' + slug + '?resume=p-1#p-1';
    assert.equal(resumeFromLocation(), false);
    assert.equal(y, undefined);
    location.href = 'https://center.study' + resumeHref(pos);
    assert.equal(location.href.includes('#'), false);
    assert.equal(resumeFromLocation(), true);
    assert.equal(y, 480);
  } finally {
    for (const [k, desc] of snapshot) {
      if (desc) Object.defineProperty(globalThis, k, desc);
      else Reflect.deleteProperty(globalThis, k);
    }
  }
});
