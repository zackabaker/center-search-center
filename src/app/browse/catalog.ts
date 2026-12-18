import { postTime } from '@/lib/dates';
import type { ContentSource, Post } from '@/lib/types';

export type Collection = ContentSource | 'threads' | 'all';

export const collections = {
  substack: { name: 'Substack', title: 'Substack essays', description: 'Adam Katz writes here under the name Dennis Bouvard.' },
  gablog: { name: 'GABlog', title: 'GABlog', description: 'Adam Katz’s writing on Generative Anthropology, politics and language.' },
  pdf: { name: 'Essays', title: 'Essays & articles', description: 'Papers, journal articles and lectures by Adam Katz and collaborators.' },
  book: { name: 'Book', title: 'Anthropomorphics', description: 'An Originary Grammar of the Center, published by Imperium Press in 2020.' },
  threads: { name: 'Threads', title: 'Threads & Q&A', description: 'Dennis Bouvard’s conversations on Reddit and X.' },
  reddit: { name: 'Reddit', title: 'Reddit threads', description: 'Questions and replies by Dennis Bouvard on Reddit.' },
  twitter: { name: 'X', title: 'X threads', description: 'Threads written by Dennis Bouvard on X.' },
  all: { name: 'All', title: 'Complete archive', description: 'All collections in one index, including the Chronicles and Anthropoetics.' },
  chronicle: { name: 'Chronicles', title: 'Chronicles of Love and Resentment', description: 'Eric Gans’s columns on culture, language and the originary hypothesis.' },
  ap: { name: 'Anthropoetics', title: 'Anthropoetics', description: 'The journal of Generative Anthropology, founded by Eric Gans at UCLA.' },
} as const satisfies Record<Collection, { name: string; title: string; description: string }>;

export const mainCollections = ['substack', 'gablog', 'pdf', 'book', 'threads'] as const;
export const referenceCollections = ['chronicle', 'ap'] as const;

export function inCollection(posts: Post[], source: Collection) {
  if (source === 'all') return posts;
  if (source === 'threads') return posts.filter(p => p.source === 'reddit' || p.source === 'twitter');
  return posts.filter(p => p.source === source);
}

// Keep year labels as printed, including year-only books and seasonal issues.
// Parse Chronicle ordinals on the server, once, for consistent client sorting.
export function publishedYear(date: string | null): number | null {
  const match = date?.match(/\b(?:19|20)\d{2}\b/);
  return match ? Number(match[0]) : null;
}

export function publicationOrder(date: string | null): number | null {
  const year = publishedYear(date);
  if (!date || !year) return null;
  const season = /^(winter|spring|summer|fall|autumn)\b/i.exec(date)?.[1].toLowerCase();
  const month: Record<string, number> = { winter: 0, spring: 3, summer: 6, fall: 9, autumn: 9 };
  return season ? Date.UTC(year, month[season]) : postTime(date) ?? Date.UTC(year, 0);
}

export function dateSpan(posts: Post[]) {
  const years = posts.map(p => publishedYear(p.date)).filter((y): y is number => y !== null);
  if (!years.length) return '';
  const first = Math.min(...years), last = Math.max(...years);
  return first === last ? String(first) : `${first}–${last}`;
}
