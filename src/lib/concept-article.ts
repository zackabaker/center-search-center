// Server-only view of the two source collections behind /concepts. Editorial
// aids are deliberately separate from the primary texts returned here.
import { conceptCues } from '../data/guide/concept-cues';
import { CONCEPTS } from '../data/guide/concepts';
import { GLOSSARY, type GlossaryEntry } from '../data/guide/glossary';
import definitions from '../data/guide/concept-glossary.json';
import { directory } from '../data/guide/concept-directory';
import crossReferences from '../../tutor/glossary.json';
import { getPublicPosts } from './parser';
import { splitPostParagraphs } from './post-paragraphs';
import { buildPhraseRegex } from './phrase-match';

type Source = { slug: string; title: string };
export type Excerpt = Source & { text: string; author: string; url: string; source: string };
type CoreEntry = {
  definitionQuote: string;
  definitionSlug: string;
  passages: { sourceSlug: string; text: string }[];
  posts: Source[];
};

const core: Record<string, CoreEntry> = definitions;
const titles = new Map(directory.map(e => [e.slug, e.term]));
const links = new Map(GLOSSARY.map(e => [e.term, e.concept || e.slug]));
const relatedBySlug = new Map(crossReferences.map(e => [e.slug, e.related]));
const extras: Record<string, string[]> = {
  'outside-option': ['succession', 'sovereignty', 'money', 'debt-and-credit'],
  succession: ['outside-option'],
  scientism: ['metalanguage', 'inquiry', 'disciplinarity', 'abstraction'],
};

let corpus: Map<string, ReturnType<typeof getPublicPosts>[number]> | undefined;
function postBySlug(slug: string) {
  corpus ??= new Map(getPublicPosts().map(post => [post.slug, post]));
  return corpus.get(slug);
}

// Resolve against the reader's own paragraphs. Some old extracts normalize
// punctuation or cross paragraph boundaries. Match the whole quote first,
// then return the actual words on a single, directly addressable paragraph.
export function excerpt(slug: string, quote: string): Excerpt | undefined {
  const post = postBySlug(slug);
  if (!post) return;
  const paras = splitPostParagraphs(post.content);
  const full = paras.join('\n\n');
  const exact = full.indexOf(quote);
  const match = exact < 0 ? buildPhraseRegex(quote, 300)?.exec(full) : null;
  if (exact < 0 && !match) return;
  const start = match?.index ?? exact;
  const end = start + (match?.[0] ?? quote).length;
  const value = full.slice(start, end + (match ? full.slice(end).match(/^[”"’).?!,]*/)?.[0].length ?? 0 : 0));
  const spans = value.split('\n\n');
  const offset = spans.length > 1 && spans[0].length < 40 ? 1 : 0;
  const paragraph = full.slice(0, start).split('\n\n').length + offset;
  const text = spans[offset].trim();
  if (!text || !paras[paragraph - 1]?.includes(text)) return;
  const author = post.author?.trim() || (post.source === 'chronicle' ? 'Eric Gans'
    : post.source === 'ap' ? 'Various Authors'
    : ['substack', 'reddit', 'twitter'].includes(post.source) ? 'Dennis Bouvard' : 'Adam Katz');
  return { slug, title: post.title, text, author, source: post.source, url: '/post/' + slug + '#p-' + paragraph };
}

function sourced(entry: CoreEntry | GlossaryEntry) {
  const lead = excerpt(entry.definitionSlug, entry.definitionQuote);
  const supporting = entry.passages.map(p => excerpt('sourceSlug' in p ? p.sourceSlug : p.slug, p.text))
    .filter((p): p is Excerpt => !!p);
  const definition = lead ?? supporting[0];
  if (!definition) return;
  const seen = new Set([definition.text]);
  const passages = supporting.filter(p => {
    if (seen.has(p.text) || definition.text.includes(p.text) || p.text.includes(definition.text)) return false;
    seen.add(p.text);
    return true;
  });
  const readings = ('sources' in entry ? entry.sources : entry.posts).flatMap(({ slug }) => {
    const post = postBySlug(slug);
    return post ? [{ slug, title: post.title }] : [];
  });
  return { definition, passages, readings };
}

// A few glossary extracts mention a term incidentally or rely on an
// earlier paragraph. Prefer these more self-contained archive passages.
const selections: Record<string, [string, string]> = {
  frame: ['truth-and-practice', 'The breaking of a frame makes you realize there was a frame; since a mistake or anomaly is essentially the collision of some other frame than the one determining your expectations, you now have two frames that happened to interfere with each other. Such interference is what brings the newly recognized frame into view.'],
  'central-authority': ['generative-anthropology-one-big-discipline', 'The center persists materially, in the form of some kind of central authority, without which we have no record of any community sustaining itself. But at the same time it persists in the entirety of the ordering of our practices in such a way as will best ensure that this central authority, however placed there, does its duty.'],
  embedment: ['sovereign-as-onomastician-in-chief', 'It’s a difference between namings that demand further abstraction (disembed from your traditions, from the chain of command you find yourself in) and namings that command further concentration (clarify the chain of command, embed more explicitly in your traditions).'],
  truth: ['the-sovereign-remembering-of-names', 'The beginning of ethics and truth is looking at what the other is looking at and showing the other I am looking at it alongside him.'],
};
const omit: Record<string, string[]> = {
  market: ['The space of the derivative is the true capitalist church.'],
  frame: ['within-language'],
  framing: ['equality-and-morality-gablog'],
  'the-big-scene': ['transposing-the-scene'],
  truth: ['fighting-pc', 'the-grammar-of-desire-and-resentment', 'the-prospects-of-sovereignty'],
};

export function getConceptArticle(slug: string) {
  const term = titles.get(slug);
  if (!term) return;
  const concept = CONCEPTS.find(c => c.slug === slug);
  const entry = core[slug] ?? GLOSSARY.find(g => g.slug === slug);
  if (!entry) return;
  const article = sourced(entry);
  if (!article) return;
  const neighbors = new Set([
    ...(extras[slug] ?? []),
    ...(concept?.relations ?? []),
    ...(relatedBySlug.get(slug) ?? []).map(name => links.get(name)),
  ]);
  const related = [...neighbors].flatMap(id => {
    const name = id && id !== slug && titles.get(id);
    return id && name ? [{ slug: id, term: name }] : [];
  });
  const aliases = GLOSSARY.flatMap(g => {
    if (g.concept !== slug || g.definitionQuote === entry.definitionQuote) return [];
    const source = sourced(g);
    return source ? [{ slug: g.slug, term: g.term, ...source }] : [];
  });
  const chosen = selections[slug] && excerpt(...selections[slug]);
  const all = [...(chosen ? [chosen] : []), article.definition, ...article.passages]
    .filter(p => !omit[slug]?.includes(p.slug) && !omit[slug]?.includes(p.text));
  const essential = Object.entries(conceptCues[slug] ?? {}).flatMap(([id, cue]) => {
    const passage = all.find(p => p.slug === id);
    return passage ? [{ ...passage, cue }] : [];
  });
  const lead = essential[0] ?? article.definition;
  const passages = all.filter(p => p.url !== lead.url || p.text !== lead.text);
  return { slug, term, definition: lead, passages, readings: article.readings, essential, related, aliases };
}
