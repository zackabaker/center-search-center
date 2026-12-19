// Small, browser-safe utilities shared across live, saved and shared answers.
// Do not import the concept corpus or any model client here.
import { TERM_TO_CONCEPT_SLUG } from './cs-terms';
import titles from '../data/answer-terms.json';

export function safeArchiveHref(href: string) {
  return /^\/intro-center-study-zack-baker(?:#p\d{2})?$/.test(href)
    || /^\/(?:post|concepts)\/[a-z0-9-]+(?:[?#][^\s\\]*)?$/i.test(href);
}

export function citations(text: string, sources: { url: string; title: string }[] = []) {
  const sourceTitles = new Map(sources.map(s => [s.url.split(/[?#]/)[0], s.title]));
  const out = new Map<string, { href: string; title: string }>();
  for (const [, title, href] of text.matchAll(/\[([^\]\n]{2,200})\]\((\/post\/[a-z0-9-]+(?:[?#][^)\s\\]*)?|\/intro-center-study-zack-baker(?:#p\d{2})?)\)/gi)) {
    const slug = href.split(/[?#]/)[0];
    // Prefer a paragraph over a bare essay link for the same source.
    const prior = out.get(slug);
    if (!prior || (prior.href === slug && href !== slug)) {
      const label = slug === '/intro-center-study-zack-baker'
        ? 'Introduction to Center Study' : sourceTitles.get(slug) || title;
      out.set(slug, { title: label, href });
    }
  }
  return Array.from(out.values());
}

const labels = new Map(Object.entries(titles));
const terms = new Map<string, string>();
for (const [term, slug] of Object.entries(TERM_TO_CONCEPT_SLUG)) {
  if (labels.has(slug)) terms.set(term, slug);
}
// Canonical article titles win over shorter matching vocabulary inside them.
for (const [slug, title] of labels) terms.set(title.toLowerCase(), slug);
export const conceptForTerm = (term: string) => terms.get(term.toLowerCase());

const candidates = [...terms.entries()].filter(([term]) => term.length > 2).sort(([a],[b]) => b.length - a.length);
export function answerConcepts(question: string, content: string) {
  const out = new Map<string, string>();
  for (const [i, text] of [question, content].entries()) {
    const words = ' ' + text.replace(/\]\([^)]+\)/g, ' ').toLowerCase().replace(/[^a-z0-9-]+/g, ' ') + ' ';
    const hits: { start: number; end: number; slug: string; term: string }[] = [];
    for (const [term, slug] of candidates) {
      // Avoid incidental, everyday words like "meaning" in the prose.
      if (i && !term.includes(' ') && !Object.hasOwn(TERM_TO_CONCEPT_SLUG, term)) continue;
      const start = words.indexOf(' ' + term + ' ');
      if (start < 0 || hits.some(hit => hit.start <= start && hit.end >= start + term.length)) continue;
      hits.push({ start, end: start + term.length, slug, term });
    }
    for (const hit of hits.sort((a,b) => a.start - b.start)) {
      if (hit.slug === 'center-study' && hits.length > 1) continue;
      if (!out.has(hit.slug)) out.set(hit.slug, labels.get(hit.slug) ?? hit.term);
    }
  }
  return [...out].slice(0, 3).map(([slug,title]) => ({slug,title}));
}

export type Message = { role: 'user' | 'assistant'; content: string };

// When branching from a previous answer, later messages cannot influence
// what the current question refers to. The root pane keeps its own context.
export function throughQuestion(history: Message[], question: string) {
  for (let i = history.length - 2; i >= 0; i--) {
    if (history[i].role === 'user' && history[i].content === question && history[i + 1].role === 'assistant') {
      return history.slice(0, i + 2);
    }
  }
  return [];
}

// A copied passage is a portable quotation. Saving it to My Study is a
// different gesture and may sync it to the reader's signed-in account.
export function excerptText({text, title, slug, anchor}: {text:string; title:string; slug:string; anchor:string}) {
  return `“${text}” — ${title}\nhttps://center.study/post/${slug}#${anchor}`;
}

export async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch { return false; }
}
