import { splitPostParagraphs } from './post-paragraphs';
import type { Passage } from './search-guide';

export type Location = { slug: string; paragraph: number; offset: number };
export type Reading = Location & { title: string; text: string; before?: string; after?: string; author: string; source?:string;date?:string|null;beforeIndex:number;afterIndex:number };
export const keyOf = (p: Location) => [p.slug, p.paragraph, p.offset].join('~');
export function decodePins(value: string | null): Location[] {
  const pins: Location[] = [];
  for (const item of new Set(value?.split(',', 4))) {
    const hit = /^([\p{L}\p{N}_.-]{1,250})~([1-9]\d{0,6})~(\d{1,8})$/u.exec(item);
    if (hit && pins.length < 3) pins.push({ slug: hit[1], paragraph: +hit[2], offset: +hit[3] });
  }
  return pins;
}
const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
const clean = (s: string) => norm(s).toLowerCase().replace(/[“”]/g, '"').replace(/[’‘]/g, "'");

export function locate(post: { content: string; title: string; author: string; source?:string;date?:string|null }, target: Passage | Location): Reading | null {
  const paras = splitPostParagraphs(post.content);
  let i: number, offset: number;
  if ('paragraph' in target) {
    i = target.paragraph - 1;
    offset = target.offset;
  } else {
    i = /^p-\d+$/.test(target.anchor ?? '') ? Number(target.anchor?.slice(2)) - 1 : -1;
    const hint = clean(target.text).replace(/^(?:…|\.\.\.)\s*|\s*(?:…|\.\.\.)$/g, '');
    const q = clean(target.query || '').replace(/"/g, '').trim();
    // The keyword index occasionally returns an excerpt spanning a heading
    // and a paragraph. Match the longest meaningful fragment in that case.
    const fragments = target.text.split(/\n\n+|…|\.\.\./).map(clean)
      .filter(s => s.length > 25).sort((a,b) => b.length - a.length);
    const candidates = [hint, hint.slice(0, 75), ...fragments, q];
    const lines = i < 0 ? paras.map(clean) : [];
    for (const part of candidates) {
      if (i >= 0) break;
      if (part) i = lines.findIndex(s => s.includes(part));
    }
    if (!paras[i]) return null;
    const line = clean(paras[i]);
    const at = candidates.filter(Boolean).map(s => line.indexOf(s)).find(n => n >= 0) ?? 0;
    offset = line.length > 1500 ? Math.max(0, at - 320) : 0;
  }
  if (!paras[i]) return null;
  const para = norm(paras[i]);
  if (offset >= para.length) return null;
  const end = para.length > 1500 ? offset + Math.max(1250, 'text' in target ? target.text.length+330 : 0) : para.length;
  const before = para.slice(0, offset) || norm(paras[i-1] || '');
  const after = para.slice(end) || norm(paras[i+1] || '');
  return {
    date:post.date, beforeIndex:offset?i+1:i,afterIndex:end<para.length?i+1:i+2,source: post.source, slug: target.slug, paragraph: i+1, offset, author: post.author, title: post.title,
    before: before.length > 650 ? '…' + before.slice(-650) : before,
    text: (offset ? '…' : '') + para.slice(offset, end) + (end < para.length ? '…' : ''),
    after: after.length > 650 ? after.slice(0, 650) + '…' : after,
  };
}

export function exactMatch(para:string,target:Passage|Location){
  const needle = 'text' in target ? clean(target.text).replace(/^…|…$/g,'').trim() : '';
  const start = needle && clean(para).indexOf(needle);
  const match = typeof start==='number' && start>=0 ? para.slice(start,start+needle.length) : undefined;
  return match;
}
