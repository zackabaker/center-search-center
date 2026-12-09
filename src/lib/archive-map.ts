// The archive map: how the texts and concepts relate, read from the flat
// tables in src/data/map/ (built by scripts/map/). Every relation carries a
// sentence copied from a text; nothing here is written by a model.
import fs from 'fs';
import path from 'path';

export type MapText = { slug: string; title: string; date: string; source: string; layer: string; contentHash: string };
export type Quote = { slug: string; sentence: string; date?: string };
export type MapConcept = {
  id: string; name: string; spellings: string[]; kind: string; seed?: boolean; proposed?: boolean;
  firstUse?: Quote; definition?: Quote;
  texts?: number; shown?: boolean; author?: string;
};
export type Reference = { refId: string; slug: string; stance: string; sentence: string };
export type Mention = { conceptId: string; slug: string; role: string; sentence: string };
export type TextLink = { from: string; to: string; how: 'explicit' | 'stated'; kind: string; sentence: string };
export type ConceptLink = { a: string; b: string; kind: string; slug: string; how: string; sentence: string };

export const ROLES = ['coins', 'defines', 'works out', 'applies', 'revises', 'sets aside'] as const;

type MapData = {
  texts: Map<string, MapText>;
  concepts: Map<string, MapConcept>;
  mentions: Mention[];
  textLinks: TextLink[];
  conceptLinks: ConceptLink[];
  references: Reference[];
  positions: Record<string, [number, number]>;
};

const DIR = path.join(process.cwd(), 'src', 'data', 'map');
function jsonl<T>(name: string): T[] {
  try {
    return fs.readFileSync(path.join(DIR, name), 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as T);
  } catch {
    return [];
  }
}

let cached: MapData | null = null;
export function archiveMap(): MapData {
  if (cached && process.env.NODE_ENV === 'production') return cached;
  let positions: Record<string, [number, number]> = {};
  try {
    positions = (JSON.parse(fs.readFileSync(path.join(DIR, 'positions.json'), 'utf-8')) as { texts: Record<string, [number, number]> }).texts;
  } catch { /* the map still reads as lists without it */ }
  cached = {
    texts: new Map(jsonl<MapText>('texts.jsonl').map((t) => [t.slug, t])),
    concepts: new Map(jsonl<MapConcept>('concepts.jsonl').map((c) => [c.id, c])),
    mentions: jsonl<Mention>('mentions.jsonl'),
    textLinks: jsonl<TextLink>('text-links.jsonl'),
    conceptLinks: jsonl<ConceptLink>('concept-links.jsonl'),
    references: jsonl<Reference>('references.jsonl'),
    positions,
  };
  return cached;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** "Jun 2006" or "Nov 16, 2021" → 2006.42; undated → null. */
export function yearOf(date: string | undefined): number | null {
  const m = /(?:([A-Za-z]{3})[a-z]*\s+)?(?:\d{1,2},\s*)?(\d{4})/.exec(date ?? '');
  if (!m) return null;
  const mo = m[1] ? MONTHS.indexOf(m[1].toLowerCase()) : 0;
  return Number(m[2]) + Math.max(0, mo) / 12;
}

/** Link to a passage: the post, opened at the quoted sentence. */
export function passageHref(slug: string, sentence: string): string {
  return `/post/${slug}?q=${encodeURIComponent(sentence.split(/\s+/).slice(0, 8).join(' '))}`;
}
