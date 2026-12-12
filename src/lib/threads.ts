import { archiveMap, ROLES, type Mention } from './archive-map';
import { getPublicPosts } from './parser';
import { postYear, postTime } from './dates';
import { CONCEPTS } from '@/data/guide/concepts';

export const hubs = new Set(CONCEPTS.map((c) => c.slug));
// A small, reviewed set of entry points. Other threads remain usable and
// linkable without manufacturing hundreds of competing search results.
export const entries = [
  'originary-hypothesis',
  'mimetic-desire',
  'originary-debt',
  'singularized-succession',
  'imperative-exchange',
];
export const featured = [
  'the-center',
  'deferral',
  'originary-scene',
  'succession',
  'money',
  'sovereignty',
  'anthropomorphics',
  'center-study',
  ...entries,
];
export type Passage = Mention & { title: string; year: string; date: string; time: number; author: string };
export type Thread = { id: string; name: string; rows: Passage[]; counts: Map<string, number>; n: number };
const clean = (s: string) => s.replace(/\s+/g, ' ').trim();

function build() {
  const map = archiveMap();
  const posts = new Map(getPublicPosts().map((p) => [p.slug, p]));
  const normalized = new Map<string, string>();
  function valid(slug: string, sentence: string) {
    const p = posts.get(slug);
    if (!p || !clean(sentence)) return false;
    if (!normalized.has(slug)) normalized.set(slug, clean(p.content));
    return normalized.get(slug)!.includes(clean(sentence));
  }
  const byId = new Map<string, Thread>(),
    byText = new Map<string, Set<string>>();
  const seen = new Set<string>();
  for (const m of map.mentions) {
    const c = map.concepts.get(m.conceptId);
    if (
      !c?.shown ||
      !['concept', 'idiom'].includes(c.kind) ||
      !ROLES.some((r) => r === m.role) ||
      !valid(m.slug, m.sentence)
    )
      continue;
    const p = posts.get(m.slug)!;
    if (!byId.has(c.id)) byId.set(c.id, { id: c.id, name: c.name, rows: [], counts: new Map(), n: 0 });
    const th = byId.get(c.id)!;
    const year = postYear(p.date) ?? 'Undated';
    const key = `${c.id}/${p.slug}`;
    if (!seen.has(key)) {
      seen.add(key);
      th.n++;
      th.counts.set(year, (th.counts.get(year) ?? 0) + 1);
      if (!byText.has(p.slug)) byText.set(p.slug, new Set());
      byText.get(p.slug)!.add(c.id);
    }
    th.rows.push({
      ...m,
      title: p.title,
      year,
      date: p.date || 'Undated',
      time: postTime(p.date) ?? Infinity,
      author: p.author || '',
    });
  }
  for (const th of byId.values()) th.rows.sort((a, b) => a.time - b.time || a.title.localeCompare(b.title));
  const relations = map.conceptLinks.filter(
    (r) => r.how !== 'computed' && byId.has(r.a) && byId.has(r.b) && valid(r.slug, r.sentence),
  );
  const citations = map.textLinks.filter((l) => posts.has(l.to) && valid(l.from, l.sentence));
  const catalog = [...byId.values()]
    .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name))
    .map(({ id, name, n }) => ({ id, name, n }));
  return { byId, byText, relations, citations, catalog, posts };
}
let index: ReturnType<typeof build> | undefined;
export function threads() {
  return (index ??= build());
}
export function indexed(id: string) {
  return entries.includes(id) && (threads().byId.get(id)?.n ?? 0) >= 3;
}
