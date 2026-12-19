// One search box, routed by the shape of what was typed.
//
//   words     a word, a name, a short phrase       → exact words first
//   sentence  a half-remembered line, a "riff"     → similar passages first
//   question  an open question                     → an answer, then passages
//
// The reader can always switch views by hand; this only picks the first one.

import titles from '../data/answer-terms.json';
import { CS_TERMS, CONCEPT_TITLES, TERM_TO_CONCEPT_SLUG } from '@/lib/cs-terms';

export type QueryShape = 'words' | 'sentence' | 'question';
export type SearchView = 'exact' | 'similar' | 'answer';

const QUESTION_OPENER =
  /^(what|whats|what's|how|why|who|whom|whose|when|where|which|is|are|was|were|does|do|did|can|could|should|would|will|explain|describe|define|tell me|summari[sz]e|compare)\b/i;

export function comparison(raw: string): [string, string] | null {
  const q = raw.trim().replace(/\?$/, '');
  const pair = q.match(/^(.{1,60}?)\s+(?:vs\.?|versus)\s+(.{1,60})$/i)
    ?? q.match(/^compare\s+(.{1,60}?)\s+(?:with|to|and)\s+(.{1,60})$/i);
  return pair ? [pair[1].trim(), pair[2].trim()] : null;
}

const idioms = new Set(CS_TERMS.map(({ term }) => term.toLowerCase()));

export function queryShape(raw: string): QueryShape {
  const q = raw.trim();
  if (!q) return 'words';
  // A question can itself mention a quoted phrase.
  if (/^["“„‟]/.test(q) || /\b(AND|OR|NOT)\b/.test(q) || idioms.has(q.toLowerCase())) return 'words';
  const words = q.split(/\s+/).length;
  if (q.endsWith('?') || comparison(q) || (words >= 3 && QUESTION_OPENER.test(q))
    || (words >= 2 && /^(define|explain|describe|summari[sz]e)\b/i.test(q))) return 'question';
  if (/["“”]/.test(q)) return 'words';
  if (words >= 6) return 'sentence';
  return 'words';
}

export function viewForShape(shape: QueryShape): SearchView {
  return shape === 'question' ? 'answer' : shape === 'sentence' ? 'similar' : 'exact';
}

/** Where a query should land, for a given view (default: by its shape). */
export function searchHref(raw: string, view?: SearchView): string {
  const q = raw.trim();
  const v = view ?? viewForShape(queryShape(q));
  if (v === 'answer') return q ? `/ask?q=${encodeURIComponent(q)}` : '/ask';
  if (!q) return '/search';
  const base = '/search?q=' + encodeURIComponent(q);
  return view ? base + '&view=' + view : base;
}

// The menu and the directory offer the same action for unlisted terms.
export function explainAction(raw: string, slug?: string) {
  const term = raw.trim().replace(/\s+/g, ' ');
  const outsideOption = /^(?:(?:an|the) )?outside[- ]option$/i.test(term);
  return {
    kind: 'AI',
    label: outsideOption ? 'Explain an outside option' : 'Explain ' + term,
    href: explanationHref(outsideOption ? 'outside option' : term, slug),
  };
}

// Keep the question human-readable on Ask. Switching back to search should
// look for the term itself, without the surrounding question.
export function explanationHref(term: string, slug?: string): string {
  const id = permanentConcept(term);
  if (id && (!slug || id === slug)) return '/concepts/' + id + '/explanation';
  const question = 'What does “' + term + '” mean in Center Study?';
  return searchHref(question, 'answer') + (slug ? '&concept=' + encodeURIComponent(slug) : '');
}

export function explanationTerm(question: string): string | undefined {
  return /^What does “(.+)” mean in Center Study\?$/.exec(question)?.[1];
}

// Only an actual title (with or without its article) can use a saved
// explanation. A nearby term, such as "mimetic crisis", needs its own answer.
const titleKey = (s: string) => s.toLowerCase().replace(/[-–—]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^the /, '');
const permanentTitles = new Map(Object.entries(titles).map(([slug,title])=>[titleKey(title),slug]));
export const permanentConcept = (name:string) => permanentTitles.get(titleKey(name));
const conceptSlugs = new Map(Object.entries(CONCEPT_TITLES).map(([slug, title]) => [titleKey(title), slug]));

export function conceptSlugForTitle(raw: string) {
  return conceptSlugs.get(titleKey(raw));
}

export function isTermQuery(raw: string) {
  return queryShape(raw) === 'words' && /[\p{L}\p{N}]/u.test(raw) && !/["“”]|\b(AND|OR|NOT)\b/.test(raw);
}

export function answerForSearch(raw: string) {
  const slug = conceptSlugForTitle(raw);
  if (slug || isTermQuery(raw)) return explainAction(raw, slug).href;
  return searchHref(raw, 'answer');
}

const TERMS_BY_LENGTH = Object.keys(TERM_TO_CONCEPT_SLUG).sort((a, b) => b.length - a.length);

/** The curated concept a query names — as the whole query, or inside a
 *  longer one ("what is deferral?"). When several are named, the one that
 *  comes first in the query wins, except that "center study" itself yields to
 *  any other concept: it is the frame of most questions ("what is an idiom in
 *  center study"), rarely their subject. */
export function findConcept(raw: string): { slug: string; title: string } | null {
  const q = raw.toLowerCase().replace(/["“”?!.,;:]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!q) return null;
  const hit = (term: string) => {
    const slug = TERM_TO_CONCEPT_SLUG[term];
    const title = slug ? CONCEPT_TITLES[slug] : undefined;
    return slug && title ? { slug, title } : null;
  };
  const exact = hit(q);
  if (exact) return exact;
  const padded = ` ${q} `;
  const found: { at: number; len: number; concept: { slug: string; title: string } }[] = [];
  for (const term of TERMS_BY_LENGTH) {
    if (term.length < 4) continue;
    const at = padded.indexOf(` ${term} `);
    if (at === -1) continue;
    // A shorter term inside a longer one already found ("scene" inside
    // "originary scene") is the same mention, not a second concept.
    if (found.some((f) => at >= f.at && at + term.length <= f.at + f.len)) continue;
    const concept = hit(term);
    if (concept) found.push({ at, len: term.length, concept });
  }
  if (found.length === 0) return null;
  found.sort((x, y) => x.at - y.at);
  const subject = found.find((f) => f.concept.slug !== 'center-study') ?? found[0];
  return subject.concept;
}
