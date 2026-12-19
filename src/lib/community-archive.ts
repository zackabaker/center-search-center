import { createHash } from 'node:crypto';
import { getPublicPosts } from './parser';
import { splitPostParagraphs } from './post-paragraphs';
import { sentences, type Community, type Contribution, type Highlighted } from './community';

// Resolve every identifier against the current public edition, including at
// display time. An essay that goes private cannot survive in the feed.
let posts: Map<string, ReturnType<typeof getPublicPosts>[number]> | undefined;
function essay(slug: string) {
  if (!/^[a-z0-9-]{1,240}$/.test(slug)) return;
  posts ??= new Map(getPublicPosts().map(p => [p.slug, p]));
  return posts.get(slug);
}

function sentenceAt(slug: string, anchor: string, index: number) {
  const post = essay(slug);
  if (!post || !/^p-[1-9]\d{0,5}$/.test(anchor) || !Number.isInteger(index) || index < 0 || index > 9999) return;
  const paragraph = splitPostParagraphs(post.content)[Number(anchor.slice(2)) - 1];
  if (!paragraph || /^#{1,6}\s/.test(paragraph)) return;
  const text = sentences(paragraph)[index];
  if (!text || text.length < 12 || text.length > 720) return;
  return { text, title: post.title, fingerprint: createHash('sha256').update(text).digest('hex').slice(0, 24) };
}

export function itemId(event: Contribution) {
  if (typeof event.slug !== 'string' || !essay(event.slug)) return;
  if (event.kind === 'reading') return event.slug;
  if (event.kind !== 'highlights' || typeof event.anchor !== 'string' || typeof event.fingerprint !== 'string') return;
  const found = sentenceAt(event.slug, event.anchor, event.sentence);
  if (found?.fingerprint !== event.fingerprint) return;
  return [event.slug, event.anchor, event.sentence, event.fingerprint].join(':');
}

export type Released = { id: string; readers: number; day?: string };

export function publicFeed(rows: Released[], preview = false): Community {
  const readings: Community['readings'] = [];
  const highlights: Highlighted[] = [];
  const visited = new Set<string>();
  for (const row of rows.sort((a, b) =>
    (b.day ?? '').localeCompare(a.day ?? '') || b.readers - a.readers || a.id.localeCompare(b.id)
  )) {
    if (row.readers < 3 || visited.has(row.id)) continue;
    visited.add(row.id);
    if (row.day) {
      const post = essay(row.id);
      if (post) readings.push({ slug: post.slug, title: post.title, day: row.day, readers: row.readers });
    } else {
      const [slug, anchor, index, signature] = row.id.split(':');
      const sentence = sentenceAt(slug, anchor, Number(index));
      if (!sentence || sentence.fingerprint !== signature) continue;
      highlights.push({ slug, title: sentence.title, anchor, text: sentence.text, readers: row.readers });
    }
  }
  return { readings: readings.slice(0, 40), highlights, preview };
}

// Real links and verbatim archive text. Sample participation is illustrative
// only. Never insert these into the shared store or merge with the real feed.
export function previewFeed(): Community {
  const samples: [slug: string, anchor: string, sentence: number, readers: number][] = [
    ['originary-debt-credit-succession', 'p-8', 1, 10],
    ['on-deferral', 'p-4', 0, 5],
    ['the-grammar-of-technology-gablog', 'p-4', 4, 5],
    ['successful-succession', 'p-2', 1, 3],
    ['data-as-currency-and-the-debt-to-the-center', 'p-1', 1, 3],
    ['originary-hypothesis-as-mobius-strip', 'p-1', 0, 3],
  ];
  const rows: Released[] = [];
  samples.forEach(([slug, anchor, index, readers]) => {
    const line = sentenceAt(slug, anchor, index);
    if (line) rows.push({ id: [slug, anchor, index, line.fingerprint].join(':'), readers });
  });
  return publicFeed(rows, true);
}

// A read event is not a distinct reader. Use it to select public titles,
// never to estimate audience size. Keep no identifiers or raw paths.
export function recentReadings(days: {day:string; counts?:Record<string,unknown>|null}[]): Community['readings'] {
  const byTitle = new Map<string,{ day:string; reads:number }>();
  for (const {day, counts} of days) {
    if (!counts) continue;
    for (const [field, value] of Object.entries(counts)) {
      const slug = /^r:\/post\/([a-z0-9-]+)$/.exec(field)?.[1];
      if (!slug) continue;
      const reads = Number(value) - Number(counts['rm:/post/'+slug] ?? 0);
      if (!Number.isSafeInteger(reads) || reads <= 0) continue;
      const previous = byTitle.get(slug);
      byTitle.set(slug,{ day: previous && previous.day > day ? previous.day : day, reads: (previous?.reads ?? 0) + reads });
    }
  }
  return [...byTitle].filter(([,row]) => row.reads >= 3)
    .sort(([,a],[,b]) => b.day.localeCompare(a.day) || b.reads-a.reads)
    .flatMap(([slug,{day}]) => {
      const post = essay(slug);
      return post ? [{slug,title:post.title,day}] : [];
    }).slice(0,40);
}
