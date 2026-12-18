// Server-side, exact-question fast path shared by Ask and the tutor. Contextual
// follow-ups, retries asking for a new answer and ambiguous matches stay live.
import { directory } from '../data/guide/concept-directory';
import { getConceptArticle } from './concept-article';
import { conceptNotes } from '../data/guide/concept-notes';
import { keptIdFor, getKept } from './tutor/kept';
import { conceptSlugForTitle, explanationTerm } from './query-shape';
import termAnswers from '../../tutor/term-answers.json';
import conceptAnswers from '../../tutor/concept-answers.json';

function subject(message: string) {
  const q = message.trim().replace(/[?.!]+$/, '').replace(/\s+in center study$/i, '');
  const term = explanationTerm(message)
    ?? /^(?:what is|what are|what's|define|explain|tell me about) (.+)$/i.exec(q)?.[1]
    ?? /^what (?:does|do) (.+?) mean$/i.exec(q)?.[1];
  return term?.toLowerCase().trim().replace(/^(?:an?|the) /,'').replace(/^[“"]|[”"]$/g, '');
}

export async function preparedAnswer(message: string, opts: {
  history?: unknown;
  fresh?: unknown;
  concept?: unknown;
  offline?: boolean;
  full?: boolean;
} = {}) {
  if (opts.fresh === true || (Array.isArray(opts.history) && opts.history.length)) return;
  const id = keptIdFor(message);
  if (!id.startsWith('q-')) {
    const kept = await getKept(id);
    if (kept) return { text: kept.a, kept: kept.id, sources: kept.sources, whole: kept.whole };
  }
  if (opts.full && !opts.offline) return;
  const key = subject(message);
  if (!key) return;
  const slug = conceptSlugForTitle(key);
  if (slug && Object.hasOwn(conceptAnswers, slug) && (!opts.concept || opts.concept === slug)) {
    return { text: conceptAnswers[slug as keyof typeof conceptAnswers].a };
  }
  if (Object.hasOwn(termAnswers, key) && (!opts.concept || opts.concept === key.replace(/ /g, '-'))) {
    return { text: termAnswers[key as keyof typeof termAnswers] };
  }
  if (!opts.offline) return;
  // The local draft can still offer a reading aid with a checked original,
  // explicitly labeled as such. Do not pretend it was generated on demand.
  const entry = directory.find(e => e.sortName.toLowerCase() === key);
  if (!entry || (opts.concept && opts.concept !== entry.slug)) return;
  const article = getConceptArticle(entry.slug);
  const note = conceptNotes[entry.slug];
  if (!article || !note) return;
  const { definition } = article;
  const source = '[' + definition.title + '](' + definition.url + ')';
  const text = [
    note.intro, note.example, note.stakes,
    '> ' + definition.text.replace(/\s*\n\s*/g, ' '),
    definition.author + ', ' + source,
  ].join('\n\n');
  return { text, studyNote: true };
}

export function preparedResponse(value: NonNullable<Awaited<ReturnType<typeof preparedAnswer>>>, cors: Record<string,string> = {}) {
  const {text, ...meta} = value;
  const lines = [
    { model: 'the Center Study tutor', saved: true, sources: [], ...meta },
    { text },
  ];
  return new Response(lines.map(line => JSON.stringify(line) + '\n').join(''), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', ...cors },
  });
}
