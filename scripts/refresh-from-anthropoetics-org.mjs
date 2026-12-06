/**
 * scripts/refresh-from-anthropoetics-org.mjs
 *
 * Re-reads the text of every Chronicle (src/data/chronicles.json) and
 * Anthropoetics article (src/data/ap_articles.json) from anthropoetics.org's
 * WordPress API, to undo scraping damage in the stored copies: stray spaces
 * where inline markup was stripped ("6 th grade", "my  Chronicle ,") and
 * paragraphs run together.
 *
 * Verbatim guard: a text is replaced only when its words, compared without
 * spacing or punctuation, match the stored copy at ≥ 98% (difflib-style
 * ratio over word sequences). Anything below is left as it was and listed in
 * scripts/out/anthropoetics-refresh-review.json for a person to look at.
 * Titles, dates and numbering are never touched.
 *
 * Usage: node scripts/refresh-from-anthropoetics-org.mjs [chronicles|ap|all]
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const API = 'https://anthropoetics.org/wp-json/wp/v2/posts';
const which = process.argv[2] ?? 'all';
const THRESHOLD = 0.98;
// LIMIT=n checks only the first n of each file; DRY=1 writes nothing.
const LIMIT = Number(process.env.LIMIT) || Infinity;
const DRY = process.env.DRY === '1';

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', mdash: '—', ndash: '–', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”' };
const decode = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(parseInt(n, 10)))
    .replace(/&([a-z]+);/gi, (m, n) => NAMED[n.toLowerCase()] ?? m);

function toText(html) {
  // Any block boundary becomes a paragraph break; everything inline is
  // dropped without leaving a space behind (the old copies' "6 th" damage).
  const marked = html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/\s+/g, ' ') // the source's own line wrapping is not a break
    .replace(/<br\s*\/?>/gi, '\u0001')
    .replace(/<li\b[^>]*>/gi, '\u0002- ')
    .replace(/<\/?(p|div|blockquote|li|ul|ol|h[1-6]|pre|table|tr|td|th|figure|figcaption|hr|section|article)\b[^>]*>/gi, '\u0002')
    .replace(/<[^>]+>/g, '');
  return decode(marked)
    .replace(/ /g, ' ')
    .split('\u0002')
    .map((b) => b.split('\u0001').map((l) => l.replace(/ +/g, ' ').trim()).filter(Boolean).join('\n'))
    .filter((b) => b && b !== '-')
    .join('\n\n');
}

const words = (s) => s.toLowerCase().normalize('NFKC').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').match(/[\p{L}\p{N}']+/gu) ?? [];

// Similarity of two word sequences: 2·matches / total, matches by LCS on a
// banded window (texts are long; the band keeps it linear-ish).
function similarity(a, b) {
  if (!a.length && !b.length) return 1;
  // Greedy aligned match with resync — fast and adequate for near-identical texts.
  let i = 0, j = 0, match = 0;
  const W = 40;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { match++; i++; j++; continue; }
    let found = false;
    for (let k = 1; k <= W && !found; k++) {
      if (i + k < a.length && a[i + k] === b[j] && a[i + k + 1] === b[j + 1]) { i += k; found = true; }
      else if (j + k < b.length && a[i] === b[j + k] && a[i + 1] === b[j + k + 1]) { j += k; found = true; }
    }
    if (!found) { i++; j++; }
  }
  return (2 * match) / (a.length + b.length);
}

async function fetchPost(slug) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`${API}?slug=${encodeURIComponent(slug)}&_fields=slug,link,content`, {
        headers: { 'User-Agent': 'center.study archive refresh', Accept: 'application/json' },
        signal: AbortSignal.timeout(30000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const arr = await res.json();
      return arr[0] ?? null;
    } catch (e) {
      if (attempt === 2) throw e;
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function refresh(file, items, slugOf, label) {
  const review = [];
  let replaced = 0, same = 0, missing = 0;
  for (const [n, e] of items.entries()) {
    if (n >= LIMIT) break;
    const slug = slugOf(e);
    let post = null;
    try { post = slug ? await fetchPost(slug) : null; } catch (err) { review.push({ id: label(e), slug, why: `fetch failed: ${err.message}` }); continue; }
    if (!post) { missing++; review.push({ id: label(e), slug, why: 'not found on anthropoetics.org' }); continue; }
    const fresh = toText(post.content.rendered);
    const sim = similarity(words(e.content), words(fresh));
    if (fresh === e.content) same++;
    else if (sim >= THRESHOLD && fresh.length > 200) {
      if (DRY && replaced < 2) console.log(`--- ${label(e)} (${(sim * 100).toFixed(1)}%)\nOLD: ${e.content.slice(0, 300)}\nNEW: ${fresh.slice(0, 300)}\n`);
      e.content = fresh;
      replaced++;
    }
    else review.push({ id: label(e), slug, why: `words differ (${(sim * 100).toFixed(1)}% match)`, link: post.link });
    if (!DRY && (n + 1) % 50 === 0) {
      console.log(`${path.basename(file)}: ${n + 1}/${items.length} · replaced ${replaced} · left ${review.length}`);
      fs.writeFileSync(file, JSON.stringify(items, null, 2));
    }
    await sleep(300);
  }
  if (!DRY) fs.writeFileSync(file, JSON.stringify(items, null, 2));
  console.log(`${path.basename(file)} done: replaced ${replaced}, unchanged ${same}, not found ${missing}, left for review ${review.length}`);
  return review;
}

const out = [];
if (which === 'chronicles' || which === 'all') {
  const f = path.join(ROOT, 'src/data/chronicles.json');
  const items = JSON.parse(fs.readFileSync(f, 'utf-8'));
  out.push(...(await refresh(f, items, (e) => `chronicle${Number(e.num)}`, (e) => `clr-${e.num}`)));
}
if (which === 'ap' || which === 'all') {
  const f = path.join(ROOT, 'src/data/ap_articles.json');
  const items = JSON.parse(fs.readFileSync(f, 'utf-8'));
  const { modernizeAnthropoeticsUrl } = await import(path.join(ROOT, 'src/lib/anthropoetics.ts'));
  // The article's slug on the new site is the last segment of its mapped URL.
  const slugOf = (e) => modernizeAnthropoeticsUrl(e.url)?.replace(/\/$/, '').split('/').pop();
  out.push(...(await refresh(f, items, slugOf, (e) => e.slug)));
}
fs.mkdirSync(path.join(ROOT, 'scripts/out'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'scripts/out/anthropoetics-refresh-review.json'), JSON.stringify(out, null, 2));
console.log(`Review list: scripts/out/anthropoetics-refresh-review.json (${out.length})`);
