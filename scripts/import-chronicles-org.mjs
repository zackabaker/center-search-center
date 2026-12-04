/**
 * scripts/import-chronicles-org.mjs
 *
 * Adds Chronicles of Love and Resentment newer than the last one in
 * src/data/chronicles.json, read from anthropoetics.org (where the journal
 * moved in late 2026) through its WordPress API, one post per number:
 *   https://anthropoetics.org/wp-json/wp/v2/posts?slug=chronicleNNN
 * Stops after three numbers in a row that aren't there.
 *
 * The text is kept verbatim: paragraphs from the post's own <p>/<blockquote>/
 * list blocks, inline markup removed, entities decoded.
 *
 * Usage: node scripts/import-chronicles-org.mjs
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.join(__dirname, '..', 'src', 'data', 'chronicles.json');
const API = 'https://anthropoetics.org/wp-json/wp/v2/posts';

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', mdash: '—', ndash: '–', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”' };
function decode(s) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(parseInt(n, 10)))
    .replace(/&([a-z]+);/gi, (m, n) => NAMED[n.toLowerCase()] ?? m);
}

function toText(html) {
  const blocks = [];
  const re = /<(p|blockquote|li|h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/gi;
  for (const m of html.matchAll(re)) {
    const t = decode(m[2].replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ''))
      .replace(/[ \t ]+/g, ' ')
      .replace(/ *\n */g, '\n')
      .trim();
    if (t) blocks.push(m[1].toLowerCase() === 'li' ? `- ${t}` : t);
  }
  return blocks.join('\n\n');
}

function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
function longDate(iso) {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  const wd = d.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  const mo = d.toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' });
  return `${wd}, ${mo} ${ordinal(d.getUTCDate())}, ${d.getUTCFullYear()}`;
}

async function getChronicle(num) {
  const res = await fetch(`${API}?slug=chronicle${num}&_fields=slug,date,title,link,content`, {
    headers: { 'User-Agent': 'center.study archive import', Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for No. ${num}`);
  const [p] = await res.json();
  if (!p) return null;
  return {
    num,
    vwSlug: `vw${num}`,
    title: decode(p.title.rendered.replace(/<[^>]+>/g, '')).trim(),
    date: longDate(p.date),
    content: toText(p.content.rendered),
    url: p.link || `https://anthropoetics.org/chronicles/chronicle${num}/`,
  };
}

const existing = JSON.parse(fs.readFileSync(OUT_PATH, 'utf-8'));
let num = Math.max(...existing.map((e) => Number(e.num))) + 1;
const added = [];
for (let misses = 0; misses < 3; num++) {
  const c = await getChronicle(num);
  if (!c || c.content.length < 200) {
    misses++;
    console.log(`No. ${num}: not found`);
    continue;
  }
  misses = 0;
  added.push(c);
  console.log(`No. ${num}: ${c.title} (${c.date}, ${c.content.length} chars)`);
  await new Promise((r) => setTimeout(r, 500));
}
if (added.length) {
  fs.writeFileSync(OUT_PATH, JSON.stringify([...existing, ...added], null, 2));
  console.log(`Added ${added.length} — src/data/chronicles.json now has ${existing.length + added.length}.`);
} else {
  console.log('Nothing new.');
}
