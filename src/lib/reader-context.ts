import { getConceptArticle } from './concept-article';
import { directory } from '@/data/guide/concept-directory';
import { conceptCues } from '@/data/guide/concept-cues';
import { conceptNotes } from '@/data/guide/concept-notes';
import { getPublicPosts } from './parser';
import { splitPostParagraphs } from './post-paragraphs';
import { makeSnippet, phraseWords } from './phrase-match';
import { lexicalPassages } from './lexical-passages';
import { rankPassages } from './ranked-passages';

const key = (s: string) => ' ' + phraseWords(s).join(' ') + ' ';
const names = directory.map(row => {
  const aliases = [row.sortName, ...row.aliases.map(a => a.term)];
  // These are distinct terms sharing a single entry.
  if (row.slug === 'debt-and-credit') aliases.push('debt', 'credit');
  return { row, quote: key(row.quote), forms: aliases.map(key).filter(s => s.trim()) };
});

function matchingNotes(text: string, question: string, slug: string, anchor: string) {
  const selected = key(text);
  const asked = key(question);
  return names.map(({ row, quote, forms }) => {
    // Specific phrases outrank generic matches. E.g. 'the originary scene'
    // should win over 'scene', even when both names occur in the index.
    let score = 0;
    let match = row.term;
    for (const form of forms) {
      const weight = asked.includes(form) ? 300 : selected === form ? 200 : selected.includes(form) ? 100 : 0;
      if (weight && weight + form.length > score) {
        score = weight + form.length;
        match = form.trim();
      }
    }
    // If the selected sentence is itself a directory quotation, favor
    // the concept it defines even when the author uses a verbal form or
    // synonym (e.g. “mimetic beings” for mimesis). Short phrases can occur
    // accidentally, so only promote substantial excerpts.
    if (score < 300 && selected.length >= 30) {
      const lead = conceptCues[row.slug]?.[slug] && getConceptArticle(row.slug)?.definition;
      const sameSource = lead && lead.url === '/post/' + slug + '#' + anchor;
      const reference = sameSource ? key(lead.text) : quote;
      const substantial = selected.length >= 80 && reference.includes(selected.trim());
      if (reference.length >= 30 && (substantial || selected.includes(reference))) {
        score = (sameSource ? 275 : 250) + Math.min(reference.length, selected.length) / 100;
        match = row.term;
      }
    }
    return { row, score, match };
  }).filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score).slice(0, 3)
    .map(({ row, match }) => ({ term: row.term, match, slug: row.slug, ...conceptNotes[row.slug] }));
}

// Selections can cross term links and paragraphs. Discard layout markup for
// locating the passage, while keeping every citation anchored to the reader.
const plain = (s: string) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
  .replace(/[*_]/g, '').replace(/\s+/g, ' ').trim();

export function readingContext(slug: string, anchor: string, selected: string, question = '') {
  if (!/^p-[1-9]\d{0,6}$/.test(anchor) || !selected.trim()) return null;
  const post = getPublicPosts().find(p => p.slug === slug);
  if (!post) return null;
  const paragraphs = splitPostParagraphs(post.content);
  const i = Number(anchor.slice(2)) - 1;
  if (!paragraphs[i]) return null;
  const text = plain(selected);
  const original = plain(paragraphs[i]);
  const around = paragraphs.slice(i, i + 12).map(plain).join(' ');
  const offset = around.indexOf(text);
  if (!text || offset < 0 || offset >= original.length) return null;
  const previous = i > 0 ? plain(paragraphs[i - 1]).slice(-320) + ' ' : '';
  const context = makeSnippet(previous + around, previous.length + offset, Math.min(text.length, 1100), 270, 380);

  // A selection like "possible replacement to the king" may be the
  // definition of a term earlier in that sentence. Label nearby terms as such.
  const direct = matchingNotes(text, question, slug, anchor);
  const lead = around.slice(Math.max(0, offset - 360), offset).split(/[.!?]\s+/).at(-1);
  const tail = around.slice(offset + text.length, offset + text.length + 360).split(/[.!?]\s+/)[0];
  const topics = direct.length ? direct : matchingNotes(lead + text + tail, '', slug, anchor);
  const target = topics[0]?.match;
  const query = target ? 'What is ' + target + '?' : (question || text).slice(0, 300);
  // Prefer a verified definition or other editorial source from the
  // matched concept. Fall back to wording matches for unlisted selections.
  const concept = topics.length ? getConceptArticle(topics[0].slug) : undefined;
  const specific = concept?.aliases.find(a => key(a.term).trim() === target);
  const material = specific ?? concept;
  const sourced = material && [material.definition, ...material.passages].find(hit =>
    hit.slug !== slug && hit.text.length <= 700 && key(hit.text).includes(key(target)));
  const unlisted = (question || text).slice(0, 300);
  const wording = !direct.length && phraseWords(unlisted).length >= 3
    ? rankPassages(unlisted, [], lexicalPassages(unlisted, 5, true), undefined, true)
      .find(hit => hit.slug !== slug && key(hit.text).includes(key(unlisted))) : null;
  const other = wording ?? sourced ?? (target ? rankPassages(query, [], lexicalPassages(query, 5), undefined, true)
    .find(hit => hit.slug !== slug) : null);
  return {
    topics, nearby: !direct.length, context,
    other: other ? { title: other.title, text: other.text, href: 'url' in other ? other.url : '/post/' + other.slug + '#' + other.anchor } : null,
  };
}

export type ReadingContext = NonNullable<ReturnType<typeof readingContext>> & { live: boolean };
