import { getConceptBySlug } from '../data/guide/concepts';
import glossary from '../../tutor/glossary.json';
import terms from '../../tutor/term-answers.json';
import concepts from '../../tutor/concept-answers.json';
import { SEARCH_ALIASES } from './vocab';
import { getPublicPosts } from './parser';
import { splitPostParagraphs } from './post-paragraphs';
import { comparison, conceptSlugForTitle, explanationTerm, queryShape } from './query-shape';
import { linkedPassages, queryBases, termRegex, type LexicalPassage } from './lexical-passages';
import { buildPhraseRegex, escapeRe, phraseWords } from './phrase-match';
import type { SemanticChunk } from './semantic';

const normalize = (s: string) => phraseWords(s).join(' ').replace(/^(?:an?|the) /, '');
const definitions = new Map(glossary.map(g => [normalize(g.term), g.definition]));
const conceptAnswers = new Map(Object.entries(concepts));
const termAnswers = new Map(Object.entries(terms));

function phrase(s: string) {
  const words = phraseWords(s).slice(0, 18);
  return words.length ? new RegExp('\\b' + words.map(escapeRe).join('[^a-z0-9]+') + 's?\\b', 'i') : null;
}

// These related forms help score a passage already retrieved by meaning.
// They must not change the results of a literal text search.
const related = new Map(Object.entries({
  ...SEARCH_ALIASES,
  imitate: ['imitation', 'mimetic', 'mimesis'],
  conflict: ['rivalry', 'violence', 'violent'],
  shared: ['joint'],
  defer: ['deferral', 'deferring'],
}));

function topic(s: string) {
  const words = phraseWords(normalize(s));
  if (!words.length || words.length > 5) return null;
  const forms = words.map(word => [word, ...(related.get(word) ?? [])].map(escapeRe).join('|'));
  return new RegExp('\\b(?:' + forms.join(')[^a-z0-9]+(?:') + ')s?\\b', 'i');
}

function intent(raw: string) {
  const q = (explanationTerm(raw) ?? raw).trim().replace(/[?.!]+$/, '').replace(/\s+in center study$/i, '');
  const pair = comparison(q)
    ?? q.match(/(?:difference|relationship|connection|distinction) between (.+?) and (.+)$/i)?.slice(1)
    ?? q.match(/^(?:how|why) (?:does|did|do|can) (.+?) (?:relate to|affect|prevent|cause|limit|defer|become|lead to|depend on) (.+)$/i)?.slice(1);
  // Preserve modifiers like "first" that disappear in a bag of words.
  const origin = q.match(/^(?:where|how) (?:did|does|do) (.+?) (?:come from|originate|come into being|come about)$/i)?.[1];
  const focus = origin ?? q.match(/^(?:what (?:is|are)|what's|explain|define|describe|tell me about|meaning of)\s+(?:the meaning of |the definition of )?(.+)$/i)?.[1]
    ?? q.match(/^what (?:does|do) (.+?) mean(?: in .+)?$/i)?.[1]
    ?? q.match(/^what (?:does|did) .{1,40}? mean by (.+)$/i)?.[1]
    ?? (queryShape(q) === 'words' && phraseWords(q).length <= 3 ? q : '');
  const general = /^(?:how|why|when|whether|(?:the )?(?:role|purpose|function|origin|meaning) of)\b/i;
  const term = !pair && focus && !general.test(focus) && phraseWords(focus).length <= 8 ? normalize(focus) : '';
  const target = phrase(term);
  const defines = target && new RegExp(target.source + String.raw`[”"’)]* (?:(?:is|are) (?:an?|the|what|who|whoever|when|that|both|whatever)|means?|names?|refers? to|designates?|consists? of|involves?|emerges? (?:from|out of))\b`, 'i');
  const bases = queryBases(term || q).filter(b => !/^(?:relationship|difference|between|compare|relate|connection|explain|define|tell|versus|why|people|mean|role)$/.test(b));
  if (!term && /\bcent(?:er|re)\b/i.test(q) && !/center study/i.test(q)) bases.push('center');
  const subject = q.match(/^how (?:did|does) (.+?) (?:emerge|arise|begin|originate|develop)\b/i)?.[1];
  const lookup = subject ? normalize(subject) : term;
  const glossaryEntry = definitions.get(lookup) ?? definitions.get(lookup.replace(/s$/, ''));
  const slug = conceptSlugForTitle(lookup);
  const saved = termAnswers.get(term) ?? (slug ? conceptAnswers.get(slug)?.a : undefined);
  const refs = new Set(Array.from(saved?.matchAll(/\/post\/[\w-]+#p-\d+/g) ?? [], m => m[0]));
  return {
    required: pair ? pair.map(topic).filter((p): p is RegExp => !!p) : origin && target ? [target] : [],
    target, defines, refs, glossaryEntry, remembered: queryShape(raw) === 'sentence',
    guide: slug ? getConceptBySlug(slug)?.passages.slice(0, 2) : undefined,
    words: bases.map(base => {
      const forms = [base, ...(related.get(base) ?? [])];
      return new RegExp(forms.map(word => termRegex(word, 'i').source).join('|'), 'i');
    }),
    line: !term && !pair && queryShape(raw) !== 'question' ? phrase(q) : null,
  };
}

type Intent = ReturnType<typeof intent>;
type Article = { slug: string; title: string; source: string; paragraphs: string[] };
let posts: Map<string, ReturnType<typeof getPublicPosts>[number]> | undefined;
const articles = new Map<string, Article>();
function article(slug: string) {
  if (!articles.has(slug)) {
    posts ??= new Map(getPublicPosts().map(p => [p.slug, p]));
    const p = posts.get(slug);
    if (p) articles.set(slug, { slug, title: p.title, source: p.source, paragraphs: splitPostParagraphs(p.content) });
  }
  return articles.get(slug);
}

type Candidate = { post: Article; index: number; similarity: number; wording: number };

// A vector may describe several paragraphs, including partial paragraphs.
// Resolve each independently against the same text the reader will open.
function candidates(plan: Intent, chunks: SemanticChunk[], lexical: LexicalPassage[], allow?: Set<string>) {
  const found = new Map<string, Candidate>();
  function add(post: Article, index: number, similarity = 0, wording = 0) {
    if (!post.paragraphs[index] || (allow && !allow.has(post.source))) return;
    const key = '/post/' + post.slug + '#p-' + (index + 1);
    const prior = found.get(key);
    found.set(key, { post, index, similarity: Math.max(prior?.similarity ?? 0, similarity), wording: Math.max(prior?.wording ?? 0, wording) });
  }
  for (const hit of [...chunks, ...lexical]) {
    const post = article(hit.slug);
    if (!post || (allow && !allow.has(post.source))) continue;
    for (const part of hit.text.split(/\n\n+/)) {
      const probe = part.trim().slice(0, 100);
      if (probe.length < 15) continue;
      const i = post.paragraphs.findIndex(p => p.includes(probe));
      if (i >= 0) add(post, i, 'score' in hit ? hit.score : 0, 'coverage' in hit ? hit.coverage : 0);
    }
  }
  if (plan.required.length) {
    for (const { slug, index } of linkedPassages(plan.required, allow)) {
      const post = article(slug);
      if (post) add(post, index);
    }
  }
  // Curated references are leads, never excerpt text. Resolve them again
  // against the public corpus, honoring the user's source restrictions.
  for (const ref of [...plan.refs, plan.glossaryEntry?.url]) {
    const m = ref?.match(/^\/post\/([\w-]+)#p-(\d+)$/);
    if (!m) continue;
    const post = article(m[1]);
    if (post) add(post, Number(m[2]) - 1);
  }
  for (const passage of plan.guide ?? []) {
    const post = article(passage.sourceSlug);
    if (!post) continue;
    const probe = normalize(passage.text).slice(0, 68);
    const i = post.paragraphs.findIndex(p => normalize(p).includes(probe));
    if (i >= 0) add(post, i);
  }
  return found;
}

// Prefer a short, self-contained window. Never splice sentences from
// different locations or use a generated answer as a quotation.
function bestWindow(p: string, plan: Intent) {
  const pieces = p.split(/(?<=[.!?])\s+(?=[A-Z“"‘(])/);
  let start = 0, best = -Infinity, text = '';
  for (let i = 0; i < pieces.length; i++) {
    start = p.indexOf(pieces[i], start);
    const end = start + pieces[i].length;
    let finish = end;
    for (let j = i + 1; j < Math.min(pieces.length, i + 3); j++) {
      const next = p.indexOf(pieces[j], finish) + pieces[j].length;
      if (next - start > 560) break;
      // Once there is a substantial passage, only extend it for more
      // evidence. Avoid filling the rest of a mobile screen with a tangent.
      const current = p.slice(start, finish);
      if (current.length >= 175 && !plan.target?.test(pieces[j]) &&
        !plan.required.some(re => !re.test(current) && re.test(pieces[j])) &&
        !plan.words.some(re => !re.test(current) && re.test(pieces[j])) &&
        !(plan.line && !plan.line.test(current) && plan.line.test(p.slice(start, next)))) break;
      finish = next;
    }
    const window = p.slice(start, finish);
    const direct = plan.target && plan.target.test(window);
    const coverage = plan.words.filter(r => r.test(window)).length / Math.max(1, plan.words.length);
    const both = plan.required.length === 2 && plan.required.every(r => r.test(window));
    const defining = plan.defines && plan.defines.test(pieces[i]);
    const directStart = plan.target && plan.target.test(pieces[i]);
    const openingHits = plan.words.filter(re => re.test(pieces[i])).length;
    const together = both && plan.required.every(re => re.test(pieces[i]));
    const rank = (together ? 2 : 0) + coverage * 3 + (direct ? 3 : 0) + (both ? 5 : 0) + (defining ? 4 : 0)
      + (directStart ? 1 : 0) + openingHits * 0.15
      + (plan.line?.test(window) ? 6 : 0)
      + (window.length >= 100 ? 0.4 : 0) - (window.length > 800 ? 1 : 0);
    if (rank > best) { best = rank; text = window; }
    start = end;
  }
  return text;
}

export function rankPassages(q: string, chunks: SemanticChunk[], lexical: LexicalPassage[], allow?: Set<string>, answer = false) {
  const plan = intent(q);
  const options = [];
  for (const [ref, { post, index, similarity, wording }] of candidates(plan, chunks, lexical, allow)) {
    const { slug, title, source, paragraphs } = post;
    const p = paragraphs[index];
    if (p.length < 40 || /^#{1,6}\s/.test(p)) continue;
    const definition = plan.glossaryEntry?.url === ref ? plan.glossaryEntry.quote : undefined;
    // A glossary quotation may use different quotation marks or whitespace.
    // Only ever show the original, contiguous text from the linked paragraph.
    const match = definition ? buildPhraseRegex(definition)?.exec(p) : null;
    const curated = !!match && match[0].length < 700;
    let text = bestWindow(p, plan);
    if (curated) {
      const end = match.index + match[0].length;
      text = p.slice(match.index, end + (p.slice(end).match(/^[”"’.,;!?)]*/)?.[0].length ?? 0));
    }
    const exact = plan.target && plan.target.test(text);
    const coverage = plan.words.filter(re => re.test(text)).length / Math.max(plan.words.length, 1);
    const both = plan.required.length === 2 && plan.required.every(re => re.test(text));
    const defines = plan.defines && plan.defines.test(text);
    const guide = plan.guide?.find(p => p.sourceSlug === slug && normalize(text).includes(normalize(p.text).slice(0, 62)));
    const cited = plan.refs.has(ref);
    const line = plan.line?.test(text);
    // A distinctively worded quotation or a verified definition wins even
    // if the embedding favored a broad discussion from a neighboring paragraph.
    const supported = curated || guide || (cited && (coverage > 0 || exact));
    if (answer && plan.required.length === 2 && !both && coverage < 1) continue;
    if (answer && !supported && !both && !line && !exact) {
      if (coverage < 0.48 || (plan.target && wording < 0.75)) continue;
      // An unmatched word may be the entire subject of the question. A
      // lexical match alone only suffices if it covers every content word.
      if (similarity < 0.5 && (wording < 0.7 || (!plan.remembered && coverage < 1))) continue;
    }
    const together = both && text.split(/(?<=[.!?])\s+/).some(s => plan.required.every(re => re.test(s)));
    const contrast = both && /\b(distinguish|whereas|unlike|rather than|difference|contrast|as opposed to|distinction)\b/i.test(text);
    const rank = (similarity || 0.55) + coverage * (plan.target ? 0.11 : 0.30) + wording * (plan.target ? 0.04 : 0.16)
      + (exact ? 0.13 : 0) + (defines ? 0.13 : 0) + (both ? 0.22 : 0)
      + (together ? 0.07 : 0) + (contrast ? 0.08 : 0) + (line ? 0.35 : 0)
      + (curated ? 0.68 : guide ? 0.35 : cited ? 0.22 : 0)
      - (text.length < 85 || text.length > 800 ? 0.06 : 0);
    if (text.length > 1100) continue;
    options.push({ slug, title, source, text, anchor: 'p-' + (index + 1), rank, curated });
  }
  options.sort((a, b) => b.rank - a.rank);
  const seen = new Set<string>();
  const fingerprints: Set<string>[] = [];
  const results = [];
  for (const { rank, ...hit } of options) {
    const title = hit.title.trim().toLowerCase();
    if (seen.has(title)) continue;
    // Essays and books can contain near-identical versions of a passage.
    const words = phraseWords(hit.text);
    const fingerprint = new Set(words.slice(2).map((word, i) => words[i] + ' ' + words[i + 1] + ' ' + word));
    const grams = [...fingerprint];
    if (fingerprints.some(prev => grams.filter(g => prev.has(g)).length >= 0.55 * Math.min(prev.size, fingerprint.size))) continue;
    seen.add(title);
    fingerprints.push(fingerprint);
    // Expanded results use a bounded relevance score, not a probability.
    const score = Math.round(1000 * rank / (1 + rank)) / 1000;
    results.push({ ...hit, score });
    if (results.length === (answer ? 6 : 12)) break;
  }
  return results;
}
