import { CONCEPT_TITLES, TERM_TO_CONCEPT_SLUG } from './cs-terms';
import { conceptSlugForTitle, explainAction, isTermQuery } from './query-shape';
import starters from '../../tutor/starters.json';

export type Passage = { slug: string; title: string; text: string; anchor?: string | null; query?: string };
export type Guide = {
  terms?: { term: string; slug: string; concept?: string; quote?: string; title?: string; source?: string }[];
  titles: { title: string; slug: string }[];
  concepts: { slug: string; quote: string; author: string; title: string; source: string;
    passage?: { text: string; source: string; sourceSlug: string } }[];
};
export type Suggestion = { kind: string; label: string; href: string; seed?: string; passage?: Passage };

let pending: Promise<Guide> | undefined;
export function loadGuide() {
  return pending ??= fetch('/api/search-index?scope=guide&rev=4&v=' + (process.env.NEXT_PUBLIC_INDEX_V ?? '2'))
    .then(r => { if (!r.ok) throw Error(); return r.json() as Promise<Guide>; })
    .catch(err => { pending = undefined; throw err; });
}

const normalize = (s: string) => s.toLowerCase().replace(/[-–—]/g, ' ').replace(/\s+/g, ' ').trim();
const withoutArticle = (s: string) => s.replace(/^(the|an|a) /, '');
const quiet = new Set(['the', 'and', 'for', 'how', 'why', 'what', 'when', 'who', 'are', 'can', 'does', 'with', 'from', 'that', 'this']);

const emptyGuide: Guide = { titles: [], concepts: [] };

export function suggestions(raw: string, guide: Guide = emptyGuide, showingResults = false): Suggestion[] {
  const q = normalize(raw);
  if (q.length < 3 || quiet.has(q) || /["“”]|\b(AND|OR|NOT)\b/.test(raw)) return [];

  // A short list of destinations, never a second results page. Prefer whole
  // names and word starts. "Big" can mean The Big Man or The Big Scene.
  const rank = (label: string) => {
    const t = normalize(label);
    if (t === q || withoutArticle(t) === q) return 0;
    if (t.startsWith(q) || withoutArticle(t).startsWith(q)) return 1;
    if (t.includes(' ' + q + ' ') || t.endsWith(' ' + q)) return 2;
    return t.includes(' ' + q) ? 3 : 4;
  };
  const byMatch = (a: Suggestion, b: Suggestion) =>
    rank(a.label) - rank(b.label) || Number(!!b.seed) - Number(!!a.seed)
      || a.label.length - b.label.length || a.label.localeCompare(b.label);
  const destinations: Suggestion[] = [
    ...guide.concepts.map(({ slug }) => ({ kind: 'Concept', label: CONCEPT_TITLES[slug], seed: slug, href: '/concepts/' + slug })),
    ...(guide.terms ?? [])
      .filter(t => !t.concept || conceptSlugForTitle(t.term) !== t.concept)
      .map(({ term, slug, concept }) => ({ kind: 'Concept', label: term, href: '/concepts/' + (concept || slug) })),
  ];
  const matches = destinations.filter(d => d.label && rank(d.label) < 3).sort(byMatch)
    .filter((item, i, list) => list.findIndex(d => d.href === item.href) === i);
  const exact = matches.find(d => rank(d.label) === 0);
  const alias = TERM_TO_CONCEPT_SLUG[q];
  const concept = exact ?? (alias && destinations.find(d => d.href === '/concepts/' + alias));
  const items: Suggestion[] = [];
  const titles = guide.titles.filter(t => rank(t.title) <= (q.length >= 5 ? 3 : 1))
    .map(t => ({ kind: 'Essay', label: t.title, href: '/post/' + t.slug })).sort(byMatch);

  if (concept) {
    // A related concept can have a broader title ("debt" → "Debt and Credit").
    // Ask about the words the reader actually supplied.
    const subject = exact ? concept.label : raw.trim();
    items.push(explainAction(subject, concept.seed), concept);
  } else {
    if (titles[0] && rank(titles[0].label) === 0) items.push(...titles.splice(0, 1));
    items.push(...matches.slice(0, 2));
  }
  const starter = q.length >= 7 && starters.find(s =>
    [s.q, ...(s.aliases ?? [])].some(wording => normalize(wording).startsWith(q))
  );
  if (starter) items.unshift({ kind: 'Question', label: starter.q, href: '/oracle/a/' + starter.id });

  // Leave ordinary Enter alone. Offer an explicit explanation even when
  // there is no matching entry or the index is still loading.
  if (!concept && !starter && isTermQuery(raw)) {
    items.splice(2);
    items.push(explainAction(raw));
  }

  // Offer a direct preview only for a strong phrase match. Single-word
  // snippets used to displace much more useful titles and definitions.
  if (!concept && q.length >= 9 && q.includes(' ')) {
    const p = guide.concepts.find(c => c.passage?.text.toLowerCase().includes(q))?.passage;
    if (p) {
      const at = p.text.toLowerCase().indexOf(q);
      const start = Math.max(0, p.text.lastIndexOf(' ', at - 12) + 1);
      items.push({ kind: 'Passage', label: (start ? '…' : '') + p.text.slice(start), href: '/post/' + p.sourceSlug,
        passage: { slug: p.sourceSlug, title: p.source, text: p.text, query: raw } });
    }
  }
  // Skip the filler essay below an ambiguous pair and avoid repeating
  // titles already visible in the live results underneath the menu.
  if ((!showingResults || !items.length) && (concept || matches.length < 2)) {
    items.push(...titles.slice(0, 2));
  }
  return items.slice(0, 3);
}
