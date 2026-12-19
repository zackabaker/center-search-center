'use client';

import { progress } from '@/lib/study-progress';
import { logAction } from '@/lib/log-action';

import { useState, useRef, useEffect, memo, useCallback, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { RESULT_LIST, RESULT_META, RESULT_TAG, RESULT_TITLE, RESULT_TEXT, MARK } from '@/components/SearchResultRow';
import { CONCEPT_TITLES, CS_TERMS_SORTED, extractFollowUps } from '@/lib/cs-terms';
import { citationTarget } from '@/lib/source-link';
import { PinnedButton, usePreview } from '@/components/PassageReader';
import ShareAnswer from '@/components/ShareAnswer';
import { rememberAnswer, type AnswerRecord } from '@/lib/answer-record';
import { answerConcepts, conceptForTerm, citations, safeArchiveHref, throughQuestion } from '@/lib/answer-reading';
import TutorWaiting from '../oracle/TutorWaiting';
import AnswerStarters from '@/components/AnswerStarters';
import { BookmarkAnswer, ExcerptControls, TutorControls, type TutorDetails } from '@/components/AnswerControls';
import SearchViews from '@/components/SearchViews';
import { Mentions } from '@/components/ConceptCard';
import { comparison, explanationTerm, searchHref } from '@/lib/query-shape';
import { ASK_MODEL_LABEL } from '@/lib/ask-model';
import { logSearch } from '@/lib/log-search';
import { passageHref, rememberPassage } from '@/lib/idioms';
import { logAccountEvent, signInUrl } from '@/lib/account-client';
import { ASK_HIGHLIGHT_STOPWORDS } from '@/lib/stopwords';

interface Source {
  slug: string;
  title: string;
  source: string;
  snippet?: string;
}

interface Passage {
  quote: string;
  title: string;
  slug: string;
  source: string;
  href: string;        // deep link to the post at the quoted passage
  verified?: boolean;  // confirmed verbatim against the corpus
}

// A retrieval excerpt — corpus text found by meaning across the whole index.
// Verbatim by construction (chunks come straight from the posts cache).
interface Excerpt { slug: string; title: string; source: string; text: string; anchor: string; curated?: boolean; }

type Origin = 'prepared' | 'shared' | 'history' | 'bookmark';
export type InitialAnswer = AnswerRecord & { origin: Origin; tutor?: TutorDetails };
interface Answer {
  origin?: Origin;
  studyNote?: boolean;
  full?: boolean;
  tutor?: TutorDetails;
  content: string;
  saved?: boolean;
  sources?: Source[];
  followUps?: string[];
  passages?: Passage[];
  /** Inline synthesis quotes that failed verbatim verification (count / total checked). */
  inlineUnverified?: { failed: number; checked: number };
  /** The model hit its output limit — the answer ends mid-thought. */
  truncated?: boolean;
  /** Which model wrote it, as the server reported (it switches to a cheaper
   *  one when the day's spending is high). */
  model?: string;
}

// Quoted spans inside the synthesis prose — the text most readers actually
// take away — extracted for the same verbatim check the Excerpts get.
function extractInlineQuotes(prose: string): string[] {
  const out: string[] = [];
  for (const m of prose.matchAll(/[“"]([^”"]{20,400})[”"]/g)) out.push(m[1]);
  return out.slice(0, 20); // verify-quotes API caps at 30 per request
}

const SOURCE_COLORS: Record<string, string> = {
  substack:  'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  gablog:    'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  book:      'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  pdf:       'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  reddit:    'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  twitter:   'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  lecture:   'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  ap:        'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
};

const SOURCE_LABELS: Record<string, string> = {
  substack: 'Substack', gablog: 'GABlog', book: 'Book', pdf: 'PDF', reddit: 'Reddit',
  twitter: 'X / Twitter', lecture: 'Lecture', ap: 'AP Journal',
};

// Mark every place a (non-stopword) query word appears in an excerpt, so the
// reader's eye lands on why this passage matched. Leading word boundary only:
// "scapegoat" also lights up "scapegoating".
function highlightQuery(text: string, query: string): React.ReactNode {
  const words = Array.from(
    new Set(
      query
        .toLowerCase()
        .split(/[^a-z0-9'’-]+/i)
        .filter((w) => w.length >= 3 && !ASK_HIGHLIGHT_STOPWORDS.has(w))
    )
  );
  if (words.length === 0) return text;
  const esc = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  let parts: string[];
  try {
    parts = text.split(new RegExp(`\\b(${esc.join('|')})`, 'gi'));
  } catch {
    return text;
  }
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className={MARK}>
        {part}
      </mark>
    ) : (
      part
    )
  );
}

type FontSize = 'sm' | 'md' | 'lg';

const FONT_SIZES: Record<FontSize, { prose: string; quote: string; list: string; h2: string; h3: string }> = {
  sm: { prose: 'text-base leading-relaxed', quote: 'text-base', list: 'text-base', h2: 'text-xl', h3: 'text-lg' },
  md: { prose: 'text-[18px] sm:text-[19px] leading-[1.60]', quote: 'text-[18px]', list: 'text-[18px]', h2: 'text-2xl', h3: 'text-xl' },
  lg: { prose: 'text-[21px] leading-[1.65]', quote: 'text-xl', list: 'text-xl', h2: 'text-[27px]', h3: 'text-2xl' },
};

// Build a single regex that matches all CS terms, longest first
const termPattern = CS_TERMS_SORTED.map(t =>
  t.term.replace(/[-/[\]{}()*+?.,\\^$|#\s]/g, '\\$&')
).join('|');
const TERM_REGEX = new RegExp(`\\b(${termPattern})\\b`, 'gi');

function linkTerms(
  text: string,
  onTerm: (query: string, display: string) => void,
  key: number
): React.ReactNode {
  const parts = text.split(TERM_REGEX);
  return parts.map((part, i) => {
    const lower = part.toLowerCase();
    const match = CS_TERMS_SORTED.find(t => t.term.toLowerCase() === lower);
    if (match) {
      const conceptSlug = conceptForTerm(lower);
      if (conceptSlug) {
        return (
          <Link
            key={`${key}-${i}`}
            href={`/concepts/${conceptSlug}`}
            title={`Concept: ${part}`}
            className="text-blue-700 dark:text-blue-400 underline decoration-dotted underline-offset-2 hover:decoration-solid hover:text-blue-800 dark:hover:text-blue-300 rounded px-0.5 -mx-0.5 py-0.5 -my-0.5 transition-colors"
          >
            {part}
          </Link>
        );
      }
      return (
        <button
          key={`${key}-${i}`}
          onClick={() => onTerm(match.query, part)}
          title={`Ask AI about "${part}"`}
          style={{ touchAction: 'manipulation' }}
          className="text-blue-700 dark:text-blue-400 underline decoration-dotted underline-offset-2 hover:decoration-solid hover:text-blue-800 dark:hover:text-blue-300 active:text-blue-900 dark:active:text-blue-200 active:bg-blue-50 dark:active:bg-blue-900/30 rounded px-0.5 -mx-0.5 py-0.5 -my-0.5 transition-colors cursor-pointer"
        >
          {part}
        </button>
      );
    }
    return part;
  });
}

function inlineMarkdown(
  text: string,
  onTerm: (query: string, display: string) => void,
  key: number
): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|\[[^\]]+\])/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**'))
      return <strong key={i} className="font-semibold text-gray-900 dark:text-white">{linkTerms(part.slice(2, -2), onTerm, key * 1000 + i)}</strong>;
    if (part.startsWith('*') && part.endsWith('*'))
      return <em key={i}>{linkTerms(part.slice(1, -1), onTerm, key * 1000 + i)}</em>;
    if (part.startsWith('`') && part.endsWith('`'))
      return <code key={i} className="font-mono text-[0.85em] bg-gray-100 dark:bg-gray-700 px-1 rounded">{part.slice(1, -1)}</code>;
    if (/^\[[^\]]+\]\([^)]+\)$/.test(part)) {
      const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      // Answer snapshots may have been supplied by another reader.
      if (m && !safeArchiveHref(m[2])) return <span key={i}>{m[1]}</span>;
      if (m) return (
        <Link key={i} href={m[2]} prefetch={false} data-search-action="ux:citation"
          className="archive-citation text-[var(--accent)] underline underline-offset-4 decoration-[var(--hairline)] hover:decoration-current">
          {m[1]}
        </Link>
      );
    }
    if (part.startsWith('[') && part.endsWith(']'))
      return <span key={i} className="text-blue-600 dark:text-blue-400 font-medium">{part}</span>;
    return <span key={i}>{linkTerms(part, onTerm, key * 1000 + i)}</span>;
  });
}

function renderMarkdown(
  text: string,
  fs: FontSize,
  onTerm: (query: string, display: string) => void
): React.ReactNode[] {
  const sz = FONT_SIZES[fs];
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith('## ')) {
      elements.push(
        <h2 key={key++} className={`${sz.h2} font-bold mt-6 mb-2 text-gray-900 dark:text-white`}>
          {inlineMarkdown(line.slice(3), onTerm, key)}
        </h2>
      );
      i++; continue;
    }
    if (line.startsWith('### ')) {
      elements.push(
        <h3 key={key++} className={`${sz.h3} font-semibold mt-4 mb-1 text-gray-800 dark:text-gray-200`}>
          {inlineMarkdown(line.slice(4), onTerm, key)}
        </h3>
      );
      i++; continue;
    }
    if (line.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].startsWith('> ')) {
        quoteLines.push(lines[i].slice(2));
        i++;
      }
      elements.push(
        <blockquote key={key++} className={`original-quote my-5 ${sz.quote}`}>
          {quoteLines.map((ql, qi) => (
            <span key={qi}>{inlineMarkdown(ql, onTerm, key * 100 + qi)}{qi < quoteLines.length - 1 && <br />}</span>
          ))}
        </blockquote>
      );
      continue;
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      const items: string[] = [];
      while (i < lines.length && (lines[i].startsWith('- ') || lines[i].startsWith('* '))) {
        items.push(lines[i].slice(2));
        i++;
      }
      elements.push(
        <ul key={key++} className={`list-disc list-outside pl-5 my-3 space-y-1.5 ${sz.list}`}>
          {items.map((item, ii) => (
            <li key={ii} className="text-gray-700 dark:text-gray-300">
              {inlineMarkdown(item, onTerm, key * 100 + ii)}
            </li>
          ))}
        </ul>
      );
      continue;
    }
    if (line.match(/^---+$/)) {
      elements.push(<hr key={key++} className="border-gray-200 dark:border-gray-700 my-5" />);
      i++; continue;
    }
    if (line.trim() === '') { i++; continue; }
    elements.push(
      <p key={key++} className={`${sz.prose} text-gray-800 dark:text-gray-200 mb-3`}>
        {inlineMarkdown(line, onTerm, key)}
      </p>
    );
    i++;
  }

  return elements;
}

const ASK_COUNT_KEY = 'csc-ask-count';
const NAMES_THRESHOLD = 5;
const NAMES_REGEX = /\b(name|names|naming|book of names|proper name|proper names)\b/i;

// ── Response cache ─────────────────────────────────────────────────────────────
const CACHE_KEY = 'csc-ask-cache';
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

interface CacheEntry { question: string; answer: Answer; ts: number; }

function getCached(question: string): Answer | null {
  try {
    const entries: CacheEntry[] = JSON.parse(localStorage.getItem(CACHE_KEY) || '[]');
    const hit = entries.find(e => e.question === question && Date.now() - e.ts < CACHE_TTL);
    return hit?.answer ?? null;
  } catch { return null; }
}

function setCache(question: string, answer: Answer) {
  try {
    const entries: CacheEntry[] = JSON.parse(localStorage.getItem(CACHE_KEY) || '[]');
    const filtered = entries.filter(e => e.question !== question && Date.now() - e.ts < CACHE_TTL).slice(0, 49);
    filtered.unshift({ question, answer, ts: Date.now() });
    localStorage.setItem(CACHE_KEY, JSON.stringify(filtered));
  } catch { /* ignore storage errors */ }
}

// ── Conversation thread persistence ────────────────────────────────────────
// The thread survives reloads and back-navigation for as long as the tab
// lives (sessionStorage — same lifetime as the per-tab sid). Before this,
// any reload silently wiped the conversation, and with it standing
// instructions like "answer in Portuguese".
const THREAD_KEY = 'csc-ask-thread';

interface ThreadSnapshot {
  qs: string[];
  history: { role: 'user' | 'assistant'; content: string }[];
  answers: [string, Answer][];
}

function loadThread(): { qs: string[]; history: ThreadSnapshot['history']; answers: Map<string, Answer> } | null {
  try {
    const raw = sessionStorage.getItem(THREAD_KEY);
    if (!raw) {
      // Preserve a tab's existing tutor conversation after consolidating the
      // readers. Only migrate completed turns, never partial streams.
      const old = JSON.parse(sessionStorage.getItem('csc-oracle-thread') ?? '[]');
      if (!Array.isArray(old)) return null;
      const turns = old.filter(t => t?.done && !t.error && typeof t.q === 'string' && typeof t.a === 'string' && t.a).slice(-12);
      if (!turns.length) return null;
      return {
        qs: turns.map(t => t.q),
        history: turns.flatMap(t => [{ role: 'user', content: t.q }, { role: 'assistant', content: t.a }]),
        answers: new Map(turns.map(t => [t.q, { content: t.a, full: true, tutor: {sources:t.sources || [], whole:t.whole || []} }])),
      };
    }
    const t = JSON.parse(raw) as ThreadSnapshot;
    const msgOk = (m: ThreadSnapshot['history'][number]) =>
      !!m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string';
    if (
      !Array.isArray(t.qs) || !t.qs.every((q) => typeof q === 'string') ||
      !Array.isArray(t.history) || !t.history.every(msgOk) ||
      !Array.isArray(t.answers) ||
      !t.answers.every((e) => Array.isArray(e) && typeof e[0] === 'string' && !!e[1] && typeof (e[1] as Answer).content === 'string')
    ) {
      // A malformed snapshot must never brick /ask for the tab's lifetime.
      sessionStorage.removeItem(THREAD_KEY);
      return null;
    }
    return { qs: t.qs, history: t.history, answers: new Map(t.answers) };
  } catch {
    try { sessionStorage.removeItem(THREAD_KEY); sessionStorage.removeItem('csc-oracle-thread'); } catch {}
    return null;
  }
}

function saveThread(
  qs: string[],
  history: { role: 'user' | 'assistant'; content: string }[],
  answers: Map<string, Answer>
) {
  try {
    const keptQs = qs.slice(-24);
    const snap: ThreadSnapshot = {
      qs: keptQs,
      history: history.slice(-24),
      // Derived from keptQs, NOT from Map order: Map.set on an existing key
      // keeps its original position, so slicing the Map evicted freshly
      // regenerated answers and let restored chips lose their answers.
      answers: keptQs.flatMap((q): [string, Answer][] => {
        const a = answers.get(q);
        return a ? [[q, a]] : [];
      }),
    };
    sessionStorage.setItem(THREAD_KEY, JSON.stringify(snap));
    sessionStorage.removeItem('csc-oracle-thread');
    return true;
  } catch { /* storage full/unavailable — the thread just won't survive a reload */ }
}

function sourceFromSlug(slug: string): string {
  const prefix = slug.split('-')[0];
  return SOURCE_LABELS[prefix] ?? prefix;
}

// Optional short view of a finished answer.
function briefOf(content: string): string {
  const prose = splitAnswer(content).prose;
  const first = prose
    .split(/\n\s*\n/)
    .map((para) => para.trim())
    .find((para) => para && !/^#{1,6}\s/.test(para) && !/^>/.test(para) && !/^[-*]\s/.test(para)) ?? '';
  return first
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*$/, '$1')
    .replace(/\[[^\]]*$/, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/(^|\s)\*([^*\n]+)\*/g, '$1$2')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

// The first sentence or two of the short answer. While the answer is still
// being written, only sentences that have ENDED are shown, so the text never
// jitters mid-word; a second sentence is added only if the pair stays short
// enough to fit the reserved box on a phone.
const SHORT_ANSWER_CHARS = 230;
// Enough prose to be worth opening. A stop in the first second can leave
// nothing but a heading marker ("##"), which is not an answer.
function hasSubstance(content: string | undefined | null): boolean {
  return !!content && content.replace(/[#*_>\-\s]/g, '').length >= 40;
}

function firstSentences(brief: string, complete: boolean): string {
  if (!brief) return '';
  // Walk the sentence endings: terminal punctuation (plus any closing quote
  // or bracket) that is followed by a space or the end of the text.
  const ABBREV = /(?:\b(?:e\.g|i\.e|cf|vs|Mr|Mrs|Dr|St|pp?|vol|no)|\b[A-Z])\.$/;
  const sentences: string[] = [];
  const re = /[.!?]+["”’)\]]*(?=\s|$)/g;
  let start = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(brief))) {
    const end = m.index + m[0].length;
    const candidate = brief.slice(start, end).trim();
    // "e.g." or an initial is not the end of a sentence — keep reading.
    if (ABBREV.test(candidate)) continue;
    // While the answer is still streaming, a terminator at the very end of
    // what has arrived may yet turn out to be an abbreviation or a decimal.
    if (!complete && end >= brief.length) break;
    sentences.push(candidate);
    start = end;
    if (sentences.length === 2) break;
  }
  const tail = brief.slice(start).trim();
  // An unterminated remainder counts only once the answer is complete.
  if (complete && tail && sentences.length < 2) sentences.push(tail);
  if (sentences.length === 0) return '';
  const [first, second] = sentences;
  if (second && first.length + 1 + second.length <= SHORT_ANSWER_CHARS) return `${first} ${second}`;
  return first;
}

function splitAnswer(content: string): { prose: string; excerpts: string } {
  const m = content.match(/\n+(?:---\s*\n+)?##\s+Excerpts\s*\n/i);
  if (!m || m.index === undefined) return { prose: content, excerpts: '' };
  return { prose: content.slice(0, m.index).trim(), excerpts: content.slice(m.index + m[0].length) };
}

// Parse the Excerpts block into structured passages:
//   > "verbatim quote"
//   **Title** · Source
//   [Read →](/post/slug?q=first+four+words)
function parsePassages(content: string): Passage[] {
  const { excerpts } = splitAnswer(content);
  if (!excerpts) return [];
  const out: Passage[] = [];
  let quote = '';
  let title = '';
  const flush = (href: string) => {
    const q = quote.trim().replace(/^["“”']+|["“”']+$/g, '').trim();
    if (q.length >= 20 && safeArchiveHref(href)) {
      const slug = href.match(/\/post\/([^?#)]+)/)?.[1] ?? '';
      out.push({ quote: q, title: title.trim() || slug, slug, source: sourceFromSlug(slug), href });
    }
    quote = '';
    title = '';
  };
  for (const raw of excerpts.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('>')) { quote += ' ' + line.replace(/^>\s?/, ''); continue; }
    const titleM = line.match(/\*\*\[?([^*\]]+?)\]?\*\*/);
    if (titleM && !line.includes('](')) { title = titleM[1].trim(); continue; }
    const hrefM = line.match(/\]\((\/post\/[^)\s]+)\)/);
    if (hrefM) flush(hrefM[1]);
  }
  return out.slice(0, 12);
}

async function verifyPassages(passages: Passage[], signal?: AbortSignal): Promise<boolean[] | undefined> {
  if (passages.length === 0) return undefined;
  try {
    const res = await fetch('/api/verify-quotes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quotes: passages.map((p) => p.quote) }),
      signal,
    });
    if (!res.ok) return undefined;
    const data = await res.json();
    return Array.isArray(data.verified) ? data.verified : undefined;
  } catch {
    return undefined;
  }
}

const AnswerBlock = memo(function AnswerBlock({ text, size, onTerm }: {
  text: string; size: FontSize; onTerm: (q: string) => void;
}) {
  return <>{renderMarkdown(text, size, onTerm)}</>;
});

export default function AskClient({ initial }: { initial?: InitialAnswer }) {
  return initial ? <AnswerReader initial={initial} searchParams={emptyParams}/> : <LiveSearch/>;
}

// A prepared page is independent of the URL query and can be rendered at build time.
const emptyParams = new URLSearchParams();
function LiveSearch(){
  const params=useSearchParams();
  return <AnswerReader searchParams={params}/>;
}
function AnswerReader({initial,searchParams}:{initial?: InitialAnswer;searchParams:Pick<URLSearchParams,'get'>}){
  const preview=usePreview();
  function openSource(e:React.MouseEvent<HTMLElement>) {
    if (e.button || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.defaultPrevented) return;
    const a=(e.target as Element).closest('a[href]');
    const target=a && citationTarget(a.getAttribute('href')!);
    if (!a || !target) return;
    e.preventDefault();
    progress('source',target.slug);
    const block=a.closest('p,blockquote,li');
    const range=document.createRange();
    if (block) {range.selectNodeContents(block);range.setEndBefore(a);}
    const before=block ? range.toString().trim() : '';
    const quoted=Array.from(before.matchAll(/["“]([^"”]{12,})["”]/g)).at(-1)?.[1];
    const quote=block?.tagName==='BLOCKQUOTE' ? before : quoted;
    preview({...target,title:a.textContent||'',text:quote || target.text});
  }
  // Kept answers, history and reader shares all use this same reader. A
  // snapshot never picks up another conversation, even on back navigation.
  const seed = useMemo<Answer | null>(() => initial ? {
    content: initial.content, origin: initial.origin, saved: true, tutor: initial.tutor,
    full: initial.origin === 'prepared', studyNote: initial.studyNote,
    followUps: extractFollowUps(initial.content, initial.question),
    passages: initial.origin === 'prepared' ? parsePassages(initial.content) : [],
  } : null, [initial]);
  const [currentQuestion, setCurrentQuestion] = useState(initial?.question ?? '');
  const pair = comparison(currentQuestion);
  const [answer, setAnswer] = useState<Answer | null>(seed);
  // Supporting excerpts are verified against individual archive paragraphs.
  const [excerpts, setExcerpts] = useState<Excerpt[] | null>(null);
  const [expandedExcerpts, setExpandedExcerpts] = useState(false);
  // Real error state — an error must never impersonate a synthesis.
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Brief hold on "Try again" after a rate-limit error
  const [coolingDown, setCoolingDown] = useState(false);
  // Start at 0 on both server and client to avoid a hydration mismatch, then
  // hydrate the real lifetime count from localStorage after mount.
  const [askCount, setAskCount] = useState<number>(0);
  useEffect(() => {
    queueMicrotask(() => {
      try { setAskCount(parseInt(localStorage.getItem(ASK_COUNT_KEY) || '0', 10)); } catch {}
    });
  }, []);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  // The reader pressed "Stop generating": the request is aborted and whatever
  // had arrived stays on screen, with Retry in place of Stop.
  const [stopped, setStopped] = useState(false);
  // Set when the server says this reader has used the day's free answers:
  // the message to show beside a "Sign in with Google" button.
  const [signInWall, setSignInWall] = useState<string | null>(null);
  const [showFull, setShowFull] = useState(true);
  const [fontSize, setFontSize] = useState<FontSize>('md');
  // Concept seed: set when arriving from a concept page
  const [conceptSeed, setConceptSeed] = useState<string | null>(null);
  const term = explanationTerm(currentQuestion);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();
  const [full, setFull] = useState(initial?.origin === 'prepared' || (!initial && searchParams.get('depth') === 'full'));
  const askHref = searchHref(currentQuestion, 'answer') +
    (conceptSeed ? '&concept=' + encodeURIComponent(conceptSeed) : '') + (full ? '&depth=full' : '');
  const openedSeed = useRef(false);
  // Tracks the last question auto-submitted from the URL ?q= param. We compare
  // against it (rather than a one-time boolean) so a *new* ?q= — e.g. a second
  // search from the home box or a clicked term — actually re-runs instead of
  // leaving the previous answer on screen.
  const lastAutoQ = useRef<string | null>(null);
  // Streaming lifecycle: abort the in-flight request and silence late state
  // updates when the user navigates away (clicks a source link, goes back)
  // mid-stream — otherwise the aborted fetch surfaced as a red "Error".
  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);
  // Questions we've already auto-retried once after a network drop, so a genuinely
  // failing request can't loop.
  const retriedRef = useRef<Set<string>>(new Set());
  // ── Conversation memory ──────────────────────────────────────────────────
  // The running thread for this session: history sent to the model (so follow-ups
  // build on prior answers), each completed answer cached by question for instant
  // revisiting, and the ordered list of questions shown as a thread strip.
  const historyRef = useRef<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const sessionAnswersRef = useRef<Map<string, Answer>>(new Map());
  const [sessionQs, setSessionQs] = useState<string[]>(initial ? [initial.question] : []);
  // Mirror of sessionQs for use inside async callbacks without stale closures.
  const sessionQsRef = useRef<string[]>([]);
  // Server Retry-After for the 429 cooldown (was a fixed 20s regardless).
  const retryAfterRef = useRef(20);
  // Whether the last failed attempt was a fresh regenerate, so "Try again"
  // carries the intent instead of silently restoring the stale cached answer.
  const failedFreshRef = useRef(false);
  // A failed regenerate keeps the good answer on screen with this note,
  // instead of blowing it away with the full error card.
  const [regenFailed, setRegenFailed] = useState<string | null>(null);

  // Record a completed turn in the thread strip and persist the whole thread.
  function recordTurn(question: string) {
    if (!sessionQsRef.current.includes(question)) {
      sessionQsRef.current = [...sessionQsRef.current, question];
      setSessionQs(sessionQsRef.current);
    }
    const persisted = saveThread(sessionQsRef.current, historyRef.current, sessionAnswersRef.current);
    // Keep the original share/history URL intact until a follow-up succeeds.
    // The destination can rehydrate without generating another answer.
    if (initial && persisted && question !== initial.question) {
      router.push(searchHref(question, 'answer') + (full ? '&depth=full' : ''), { scroll: false });
    }
  }
  useEffect(() => {
    // Set true on every (re)mount — not just initial — so a StrictMode or HMR
    // remount doesn't leave it stuck false and silently drop answer completions.
    mountedRef.current = true;
    return () => { mountedRef.current = false; abortRef.current?.abort(); };
  }, []);

  // Rehydrate the conversation thread. Declared BEFORE the ?q= auto-submit
  // effect (effects run in declaration order) so a restored thread is already
  // in place when the URL question re-runs — the restore is then an instant
  // session hit with the model-visible history intact.
  useEffect(() => {
    if (initial && seed) {
      if (openedSeed.current) return;
      openedSeed.current = true;
      historyRef.current = [
        { role: 'user', content: initial.question },
        { role: 'assistant', content: splitAnswer(initial.content).prose },
      ];
      sessionAnswersRef.current = new Map([[initial.question, seed]]);
      sessionQsRef.current = [initial.question];
      if (initial.origin === 'prepared') {
        rememberAnswer(initial);
        logAction('saved');
      }
      return;
    }
    const t = loadThread();
    if (!t || t.qs.length === 0) return;
    historyRef.current = t.history;
    sessionAnswersRef.current = t.answers;
    sessionQsRef.current = t.qs;
    queueMicrotask(() => {
      // Only restore when this is still the active thread.
      if (!mountedRef.current || sessionAnswersRef.current !== t.answers) return;
      setSessionQs(t.qs);
      if (searchParams.get('q')) return;
      const last = t.qs[t.qs.length - 1];
      const a = t.answers.get(last);
      if (a) {
        setCurrentQuestion(last);
        setAnswer(a);
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (initial) return;
    const q = searchParams.get('q')?.trim().slice(0, 4000);
    const hint = searchParams.get('concept');
    const concept = hint && /^[a-z0-9-]{1,100}$/.test(hint) ? hint : null;
    if (q && q !== lastAutoQ.current) {
      lastAutoQ.current = q;
      // Wait through React's development remount. A URL search starts a
      // clean conversation unless this exact turn was restored from the tab.
      queueMicrotask(() => {
        if (!mountedRef.current || lastAutoQ.current !== q) return;
        setConceptSeed(concept);
        if (!sessionAnswersRef.current.has(q)) {
          abortRef.current?.abort();
          historyRef.current = [];
          sessionAnswersRef.current.clear();
          sessionQsRef.current = [];
          setSessionQs([]);
          setAnswer(null);
          setRegenFailed(null);
          try { sessionStorage.removeItem(THREAD_KEY); sessionStorage.removeItem('csc-oracle-thread'); } catch {}
        }
        if (navigator.webdriver) { setInput(q); return; }
        void submit(q, concept ?? undefined, { fromUrl: true });
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`;
    }
  }, [input]);

  // Preserve the conversation and the concept seed when a reader selects a
  // term, while keeping the callback stable across streamed paragraphs.
  const termAction = useRef<(q: string) => void>(() => {});
  useEffect(() => {
    termAction.current = q => { void submit(q, conceptSeed ?? undefined); };
  });
  const handleTermClick = useCallback((q: string) => termAction.current(q), []);

  // Give the answer a head start. Fetch related texts once prose starts
  // arriving, or as a fallback if the answer is unavailable.
  const isSnapshot = !!answer?.origin && answer.origin !== 'prepared';
  // Reading a private copy never sends its question to semantic retrieval.
  const excerptQuery = !isSnapshot && (!isLoading || answer?.content) ? currentQuestion : '';
  useEffect(() => {
    if (!excerptQuery) return;
    const controller = new AbortController();
    fetch('/api/semantic', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: excerptQuery, expand: true, intent: 'answer' }),
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (controller.signal.aborted) return;
        setExcerpts(d?.results ?? []);
      })
      .catch(() => {
        if (!controller.signal.aborted) setExcerpts([]);
      });
    return () => controller.abort();
  }, [excerptQuery]);

  async function submit(q: string, concept?: string, opts?: { fromUrl?: boolean; fresh?: boolean; isRetry?: boolean; manualRetry?: boolean; started?: number }) {
    if (q.trim().length < 2) return;
    if(!opts?.isRetry)progress('start');
    const question = q.trim().slice(0, 4000);
    // A deliberate regenerate — the Regenerate button, or re-sending the exact
    // question already on screen. Bypasses the caches (which made every "redo"
    // return byte-identical text) and tells the server to vary the answer.
    const fresh =
      opts?.fresh === true ||
      (!opts?.isRetry && question === currentQuestion && !!answer?.content);
    setInput('');
    setOffline(false);
    setStopped(false);
    setSignInWall(null);
    setShowFull(true);
    setCurrentQuestion(question);
    // Clear any previous failure up front — the cache-hit early returns below
    // never reach the later setError(null), and the error state has render
    // precedence, so a stale error would otherwise mask the restored answer.
    setError(null);
    setRegenFailed(null);

    if (!opts?.isRetry) {
      setExpandedExcerpts(false);
      setExcerpts(null);
      textareaRef.current?.blur();
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    // A new question always supersedes whatever is in flight — abort it first
    // so a still-streaming previous answer can't keep updating the screen.
    abortRef.current?.abort();

    // Keep the question in the URL: back from a post restores this answer
    // (cache/session makes it instant), refresh re-runs it, and the page is
    // addressable. lastAutoQ stops the searchParams effect from re-submitting.
    if (lastAutoQ.current !== question) {
      lastAutoQ.current = question;
      if (!initial) router.replace(searchHref(question, 'answer') + (full ? '&depth=full' : ''), { scroll: false });
    }

    // History sent to the model so a follow-up builds on the conversation.
    // 12 messages = 6 exchanges — at 6, a standing instruction like "answer
    // in Portuguese" fell out of the window after three follow-ups.
    const prior = currentQuestion && historyRef.current.length ? throughQuestion(historyRef.current, currentQuestion) : [];
    const visibleAnswer = sessionAnswersRef.current.get(currentQuestion);
    const history = prior.length ? prior : visibleAnswer ? [
      { role: 'user' as const, content: currentQuestion },
      { role: 'assistant' as const, content: splitAnswer(visibleAnswer.content).prose },
    ] : historyRef.current;
    const sentHistory = history.slice(-12);

    // A regenerate of a standalone question (history is exactly this
    // question's own exchange) must overwrite the 24h cache — otherwise a
    // truncated first answer kept being served in every new tab, immune to
    // regeneration. Follow-ups deeper in a thread still skip the cache.
    const standalone =
      sentHistory.length === 0 ||
      (fresh && sentHistory.length === 2 && sentHistory[0].role === 'user' && sentHistory[0].content === question);

    if (!fresh) {
      // Already answered this exact question in this session → show it instantly.
      const sessionHit = sessionAnswersRef.current.get(question);
      if (sessionHit) {
        abortRef.current = null;
        logAction('cached'); progress('answer');
        setAnswer(sessionHit);
        setIsLoading(false);
        return;
      }
      // Cache hit — only for standalone questions. Follow-ups depend on the
      // conversation, so they must not collide with the question-keyed cache.
      if (sentHistory.length === 0 && !full) {
        const cached = getCached(question);
        if (cached) {
          abortRef.current = null;
          logAction('cached'); progress('answer');
          setAnswer(cached);
          sessionAnswersRef.current.set(question, cached);
          historyRef.current.push({ role: 'user', content: question }, { role: 'assistant', content: splitAnswer(cached.content).prose });
          recordTurn(question);
          setIsLoading(false);
          return;
        }
      }
    }

    // Log only real generations. Cache restores and the silent auto-retry used
    // to be logged as fresh asks too — which made one reader's reloads read as
    // an 8x overnight retry storm in the search log.
    if (!opts?.isRetry) {
      if (opts?.manualRetry) logAction('retry');
      else if (fresh) logAction('regenerate');
      else {
        logSearch(question, 'ask', undefined, opts?.fromUrl ? 'url' : 'submit');
        logAccountEvent({ type: 'query', q: question, kind: 'ask' });
        if (sentHistory.length) logAction('followup');
        if (full) logAction('in-depth');
      }
    }
    const started = opts?.started ?? performance.now();
    let firstMs: number | undefined;

    setIsLoading(true);
    setError(null);
    setAnswer({ content: '' });

    // Fresh controller for this request
    const ac = new AbortController();
    abortRef.current = ac;

    // Increment lifetime ask counter
    try {
      const next = askCount + 1;
      localStorage.setItem(ASK_COUNT_KEY, String(next));
      setAskCount(next);
    } catch {}

    try {
      const res = await fetch(full ? '/api/tutor/chat' : '/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: question,
          history: sentHistory,
          ...(concept ? { concept } : {}),
          ...(fresh ? { fresh: true } : {}),
        }),
        signal: ac.signal,
      });

      if (!res.ok) {
        // Honor the server's Retry-After on a 429 instead of a fixed 20s hold.
        const ra = Number(res.headers.get('Retry-After'));
        retryAfterRef.current = Number.isFinite(ra) && ra > 0 ? Math.min(ra, 120) : 20;
        let msg = 'Failed';
        let code: string | undefined;
        try {
          const body = await res.json();
          msg = body.error === 'ANTHROPIC_API_KEY not configured' ? 'AI answers are unavailable here.' : body.error || msg;
          code = body.code;
        } catch { /* non-JSON error body */ }
        // Out of free answers: not an error — ask the reader to sign in, and
        // keep whatever answer was already on screen.
        if (code === 'signin') {
          if (mountedRef.current && abortRef.current === ac) {
            setAnswer(sessionAnswersRef.current.get(question) ?? null);
            setShowFull(false);
            logAction('blocked');
            setSignInWall(msg);
          }
          return;
        }
        if (code === 'offline' && abortRef.current === ac) setOffline(true);
        throw new Error(msg);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error('No response stream');
      const decoder = new TextDecoder();
      let content = '';
      let sources: Source[] | undefined;
      let truncated = false;
      let model: string | undefined;
      let saved = false;
      let studyNote = false;
      let tutor: TutorDetails | undefined;
      let streamError: string | undefined;
      let buffer = '';

      // Update in batches. The reference list is independent of the prose
      // and the Excerpts block is parsed just once, when complete.
      let lastFlush = 0;
      const flush = () => setAnswer({ content, sources, model, saved, tutor, full });

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        let dirty = false;
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const data = JSON.parse(line);
            // Ignore chunks from a request that's been superseded by a newer one
            if (abortRef.current !== ac) continue;
            if (data.text) {
              if (data.text.trim()) firstMs ??= performance.now() - started;
              content += data.text;
              dirty = true;
            }
            if (Array.isArray(data.sources)) {
              if (full || data.kept) {
                tutor = { sources: data.sources, whole: data.whole ?? [], archived: data.archived, kept: data.kept };
                if (data.archived) saved = true;
              } else {
                sources = data.sources;
              }
              dirty = true;
            }
            if (tutor && data.check) { tutor.check = data.check; tutor.cost = data.cost; }
            if (data.studyNote) studyNote = true;
            if (typeof data.error === 'string') streamError = data.error;
            if (data.saved === true) saved = true;
            if (data.truncated) truncated = true;
            if (typeof data.model === 'string') model = data.model;
          } catch { /* skip malformed lines */ }
        }
        if (dirty && Date.now() - lastFlush > 160) {
          lastFlush = Date.now();
          flush();
        }
      }


      if (!mountedRef.current || abortRef.current !== ac || ac.signal.aborted) return;
      if (streamError) throw new Error(streamError);
      if (!content.trim()) throw new Error('No answer was returned.');
      const followUps = extractFollowUps(content, question);
      const passages = parsePassages(content);
      const finalAnswer: Answer = { content, sources, followUps, passages, saved, studyNote, tutor, full, ...(model ? { model } : {}), ...(truncated ? { truncated: true } : {}) };
      const totalMs = performance.now() - started;
      if (truncated) logAction('truncated');
      else { logAction(saved ? 'saved' : 'live', { firstMs: firstMs ?? totalMs, totalMs }); progress('answer'); }
      setAnswer(finalAnswer);
      if (!truncated && hasSubstance(content)) rememberAnswer({ question, content, studyNote });
      // Record the turn: cache standalone answers, remember every answer for the
      // session thread, and append to the model-visible history (prose only, to
      // keep follow-up context lean).
      if (standalone && !full && !truncated) setCache(question, finalAnswer);
      sessionAnswersRef.current.set(question, finalAnswer);
      // If the immediately preceding exchange is this same question (any
      // regenerate path, including one restored from a snapshot), replace its
      // answer instead of appending a consecutive duplicate exchange.
      const h = historyRef.current = sentHistory.slice();
      if (h.length >= 2 && h[h.length - 2].role === 'user' && h[h.length - 2].content === question && h[h.length - 1].role === 'assistant') {
        h[h.length - 1] = { role: 'assistant', content: splitAnswer(content).prose };
      } else {
        h.push({ role: 'user', content: question }, { role: 'assistant', content: splitAnswer(content).prose });
      }
      recordTurn(question);

      // Verify verbatim against the corpus (one cheap request, after
      // streaming — never blocks the answer, aborts on navigation). Checks
      // BOTH the Excerpts passages and the quotes inside the synthesis prose:
      // the prose is what most readers take away, so it can't be exempt.
      const inlineQuotes = studyNote ? [] : extractInlineQuotes(splitAnswer(content).prose);
      if (passages.length > 0 || inlineQuotes.length > 0) {
        const combined = [
          ...passages.map((p) => ({ kind: 'passage' as const, quote: p.quote })),
          ...inlineQuotes.map((q) => ({ kind: 'inline' as const, quote: q })),
        ].slice(0, 30);
        verifyPassages(combined as unknown as Passage[], ac.signal).then((verified) => {
          if (!verified || !mountedRef.current || ac.signal.aborted) return;
          const passageVerified = verified.slice(0, passages.length);
          const inlineVerified = verified.slice(passages.length);
          const failed = inlineVerified.filter((v) => v === false).length;
          const withVerify: Answer = {
            ...finalAnswer,
            passages: passages.map((p, i) => ({ ...p, verified: passageVerified[i] })),
            inlineUnverified: inlineVerified.length > 0 ? { failed, checked: inlineVerified.length } : undefined,
          };
          setAnswer((prev) => (prev && prev.content === content ? withVerify : prev));
          if (standalone && !full && !truncated) setCache(question, withVerify);
          sessionAnswersRef.current.set(question, withVerify);
          saveThread(sessionQsRef.current, historyRef.current, sessionAnswersRef.current);
        });
      }
    } catch (err) {
      // User navigated away / started a new question — not a real error
      if (ac.signal.aborted || (err instanceof Error && err.name === 'AbortError')) return;
      // A bare fetch TypeError means the connection dropped mid-stream — most
      // commonly because a mobile tab was backgrounded and the OS killed the
      // request. Transparently retry once when we're current, instead of
      // stranding the user on a red error that forces a manual re-search.
      const isNetworkDrop = err instanceof TypeError;
      if (isNetworkDrop && abortRef.current === ac && !retriedRef.current.has(question)) {
        retriedRef.current.add(question);
        if (mountedRef.current) submit(question, concept, { isRetry: true, fresh, started });
        return;
      }
      if (mountedRef.current && abortRef.current === ac) {
        const msg = err instanceof Error ? err.message : 'Something went wrong';
        logAction('failed');
        failedFreshRef.current = fresh;
        // A failed regenerate must not blow away the good answer already on
        // screen — restore it and surface the failure as a small note.
        const prior = fresh ? sessionAnswersRef.current.get(question) : undefined;
        if (prior) {
          setAnswer(prior);
          setRegenFailed(msg);
        } else {
          setError(msg);
          setAnswer(null);
        }
        // Rate-limited: an immediate "Try again" would just re-trigger the
        // same 429 — hold the button for a beat instead of inviting the loop.
        if (/too many requests|rate limit/i.test(msg)) {
          setCoolingDown(true);
          setTimeout(() => { if (mountedRef.current) setCoolingDown(false); }, retryAfterRef.current * 1000);
        }
      }
    } finally {
      // Only the request that's still current may clear the loading state —
      // a superseded request must not turn off the spinner for the new one.
      if (mountedRef.current && abortRef.current === ac) setIsLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.shiftKey || isLoading) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    e.preventDefault();
    if (input.trim().length >= 2) void submit(input);
  }

  function downloadAnswer() {
    if (!answer?.content || !currentQuestion) return;
    const filename = currentQuestion.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60) + '.md';
    const srcs = answer.sources?.map(s => `- [[${s.title}]] (${SOURCE_LABELS[s.source] || s.source})`).join('\n') || '';
    const md = `# ${currentQuestion}\n\n${answer.content}${srcs ? `\n\n## Sources\n\n${srcs}` : ''}\n`;
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }

  const concepts = useMemo(() => !isLoading && answer?.content
    ? answerConcepts(currentQuestion, answer.content) : [], [currentQuestion, isLoading, answer?.content]);
  const citedTexts = useMemo(() => !isLoading && answer?.content
    ? citations(answer.content, answer.tutor?.sources) : [], [isLoading, answer?.content, answer?.tutor?.sources]);
  const visibleThread = currentQuestion && !sessionQs.includes(currentQuestion) ? [...sessionQs, currentQuestion] : sessionQs;
  const measured=useRef('');
  useEffect(()=>{
    if (!initial || initial.origin!=='prepared')return;
    const begin=()=>{
      if(measured.current===initial.question || !sessionStorage.getItem('csc-human'))return;
      measured.current=initial.question;
      progress('start','','prepared');
      progress('answer');
    };
    const start=()=>queueMicrotask(()=>{try{begin()}catch{}});
    try{begin()}catch{return}
    window.addEventListener('study-input',start);
    return ()=>window.removeEventListener('study-input',start);
  },[initial]);
  const ready = !isLoading && !error && !stopped && !signInWall && !!answer?.content;
  const found = answer?.tutor
    ? new Set([...answer.tutor.sources, ...answer.tutor.whole].map(s => s.url.split(/[?#]/)[0])).size
    : answer?.sources?.length ?? 0;
  const status = isLoading
    ? answer?.content ? 'Writing your answer…' : 'Preparing your answer…'
    : stopped ? 'Generation stopped' : error || signInWall ? 'Answer unavailable' : 'Answer ready';

  const showNamesHint = askCount >= NAMES_THRESHOLD || NAMES_REGEX.test(currentQuestion);

  // Keep sources already shown in the AI excerpts out of the additional reading list.
  const visibleExcerpts = expandedExcerpts ? excerpts : excerpts?.slice(0, 2);
  const passageSlugs = new Set((answer?.passages ?? []).map((p) => p.slug));
  for (const x of visibleExcerpts ?? []) passageSlugs.add(x.slug);
  for (const x of citedTexts) if (x.href.startsWith('/post/')) passageSlugs.add(x.href.split(/[?#]/)[0].slice(6));
  const topPosts = (answer?.sources ?? []).filter((s) => !passageSlugs.has(s.slug)).slice(0, 6);

  const provenance = answer?.origin === 'shared' ? 'Answer shared by a reader'
    : answer?.studyNote ? 'AI-assisted study note · from the concept guide'
    : answer?.origin === 'history' ? 'AI answer · from your history'
    : answer?.origin === 'bookmark' ? 'AI answer · saved in My Study'
    : answer?.saved ? 'AI answer · prepared in advance'
    : `AI answer · ${answer?.model ?? (answer?.full ? 'Center Study tutor' : ASK_MODEL_LABEL)}`;
  const composer = (
    <form
      className="mb-6"
      onSubmit={e => { e.preventDefault(); if (!isLoading && input.trim().length >= 2) void submit(input); }}
    >
      <div className="flex items-end gap-1 p-1 border border-[var(--ink-2)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--accent)]">
        <textarea
          ref={textareaRef}
          aria-label={currentQuestion ? 'Ask a follow-up' : 'Your question'}
          value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKeyDown}
          placeholder={currentQuestion ? 'Ask a follow-up…' : 'Ask a question about the archive…'}
          rows={1} maxLength={4000}
          className="min-w-0 flex-1 resize-none bg-transparent py-2.5 px-2 text-base leading-6 focus:outline-none"
        />
        <button type="submit" disabled={isLoading || input.trim().length < 2}
          className="inline-flex shrink-0 items-center justify-center gap-2 min-h-11 px-4 text-sm font-medium bg-[var(--accent)] text-[var(--background)] disabled:opacity-50">
          Ask <span aria-hidden>→</span>
        </button>
      </div>
      <div className="flex flex-wrap gap-x-4 justify-between items-center text-[13px] text-[var(--ink-2)]">
        <label className="flex gap-2 items-center min-h-11 cursor-pointer">
          <input type="checkbox" className="size-4 accent-[var(--accent)]" checked={full} onChange={e => setFull(e.target.checked)} />
          In-depth answer
        </label>
        {currentQuestion && <span>{isSnapshot ? 'A follow-up sends this question and answer as context.' : 'Uses this conversation for context.'}</span>}
      </div>
    </form>
  );

  function newConversation() {
    abortRef.current?.abort();
    abortRef.current = null;
    lastAutoQ.current = null;
    historyRef.current = [];
    sessionAnswersRef.current.clear();
    sessionQsRef.current = [];
    try { sessionStorage.removeItem(THREAD_KEY); sessionStorage.removeItem('csc-oracle-thread'); } catch {}
    setIsLoading(false);
    setFull(false);
    setInput('');
    setError(null);
    setStopped(false);
    setExcerpts(null);
    setSessionQs([]);
    setConceptSeed(null);
    setCurrentQuestion('');
    setAnswer(null);
    setRegenFailed(null);
    if (initial) router.push('/ask');
    else router.replace('/ask', { scroll: false });
  }

  return (
    <main onClickCapture={openSource} className="w-full max-w-3xl mx-auto px-4 sm:px-6 pb-28">
      <header className="border-b border-[var(--hairline)] flex flex-wrap items-center justify-between min-h-12 gap-2 text-sm text-[var(--accent)]">
        <div className="flex gap-4 items-center">
          <button onClick={() => router.back()} className="hidden sm:inline-flex items-center min-h-11 hover:underline">← Back</button>
          <Link href="/my-study?tab=questions" className="inline-flex min-h-11 items-center hover:underline">Past questions</Link>
        </div>
        <div className="flex items-center gap-3 ml-auto">
          {currentQuestion && <button onClick={newConversation} className="min-h-11 hover:underline">New question</button>}
          {ready && (
            <details className="relative">
              <summary className="cursor-pointer min-h-11 list-none flex items-center justify-center min-w-11 text-lg" aria-label="Answer options">Aa</summary>
              <div className="absolute right-0 z-20 w-56 p-3 bg-[var(--background)] border border-[var(--hairline)]">
                <p className="text-[var(--ink-2)]">Text size</p>
                <div className="flex mb-2">
                  {(['sm', 'md', 'lg'] as FontSize[]).map((f,i) => (
                    <button key={f} onClick={() => setFontSize(f)} aria-label={['Small text','Medium text','Large text'][i]}
                      aria-pressed={fontSize === f} className={`flex-1 min-h-11 font-serif aria-pressed:bg-[var(--accent)] aria-pressed:text-[var(--background)] ${['text-sm', 'text-base', 'text-xl'][i]}`}>A</button>
                  ))}
                </div>
                <button onClick={downloadAnswer} className="block min-h-11 hover:underline">Download Markdown</button>
                {!isSnapshot && <button
                  onClick={e => { e.currentTarget.closest('details')?.removeAttribute('open'); void submit(currentQuestion, conceptSeed ?? undefined, { fresh: true }); }}
                  className="block min-h-11 hover:underline">Regenerate</button>}
              </div>
            </details>
          )}
        </div>
        <PinnedButton />
      </header>
      <div role="status" aria-live="polite" className="sr-only">{currentQuestion ? status : ''}</div>
      {!currentQuestion ? (
        <div className="py-8 sm:py-12">
          <h1 className="font-serif text-4xl mb-3">Ask AI</h1>
          <p className="text-[var(--ink-2)] leading-relaxed mb-6">
            Explore a question through the original texts. Each answer links back to the archive.
          </p>
          {composer}
          <AnswerStarters />
          {showNamesHint && <Link className="block text-sm text-[var(--ink-2)] mt-6" href="/names">Book of Names →</Link>}
        </div>
      ) : (
        <div className="py-6 sm:py-9">
          {visibleThread.length > 1 && (
            <details className="mb-4 text-sm">
              <summary className="text-[var(--accent)] cursor-pointer py-2">This conversation · {visibleThread.length} questions</summary>
              <ol>
                {visibleThread.map((q, i) => (
                  <li key={i} className="border-b border-[var(--hairline)]">
                    <button disabled={q === currentQuestion} onClick={() => submit(q)}
                      className="w-full text-left py-2 min-h-11 break-words hover:underline disabled:text-[var(--ink-2)]">
                      {i + 1}. {q}
                    </button>
                  </li>
                ))}
              </ol>
            </details>
          )}
          {conceptSeed && <Link href={'/concepts/' + encodeURIComponent(conceptSeed)} className="text-sm text-[var(--accent)] hover:underline mb-3 inline-block">
            ← {CONCEPT_TITLES[conceptSeed] ?? conceptSeed.replace(/-/g, ' ')}
          </Link>}
          <h1 className="font-serif text-[1.75rem] sm:text-[2.3rem] font-medium leading-[1.13] tracking-tight [overflow-wrap:anywhere] mb-3">{currentQuestion}</h1>
          <SearchViews q={term ?? currentQuestion} active="answer" answerHref={askHref} onPick={view => view === 'answer'} />

          <section aria-label="Answer" id="full-answer" className="mb-6 scroll-mt-20">
            <div className="mb-3 min-h-11 flex items-center justify-between gap-3 text-[13px] text-[var(--ink-2)]">
              <span className="inline-flex items-center gap-2">
                {isLoading ? <TutorWaiting writing={!!answer?.content} found={found} /> : ready ? provenance : status}
              </span>
              {isLoading && (
                <button
                  type="button"
                  aria-label="Stop generating"
                  className="min-h-11 px-2 text-sm hover:underline underline-offset-4"
                  onClick={() => {
                    abortRef.current?.abort();
                    logAction('stopped');
                    setStopped(true);
                    setIsLoading(false);
                  }}
                >
                  Stop
                </button>
              )}
            </div>
            {showFull && answer?.content && !error && !signInWall ? (
              <div>
                {answer.origin === 'shared' && (
                  <p className="text-sm leading-relaxed text-[var(--ink-2)] mb-5 border-l-2 border-[var(--hairline)] pl-3">This is a reader’s copy. Check its claims against the original texts.</p>
                )}
                <div className="font-serif [overflow-wrap:anywhere]">
                  {(isSnapshot ? answer.content : splitAnswer(answer.content).prose).split(/\n{2,}/).map((block, i) => (
                    <AnswerBlock key={i} text={block} size={fontSize} onTerm={handleTermClick} />
                  ))}
                </div>
                {!!answer.inlineUnverified?.failed && !isLoading && (
                  <p className="mt-4 text-sm text-[var(--ink-2)]">Some quoted words could not be matched exactly. Please check the source before citing.</p>
                )}
                {regenFailed && !isLoading && (
                  <p className="mt-4 text-xs text-amber-700 dark:text-amber-400">
                    {'Couldn’t regenerate ('}{regenFailed}{') — showing the previous answer. Try again in a moment.'}
                  </p>
                )}
                {answer.truncated && !isLoading && (
                  <p className="mt-4 text-xs text-amber-700 dark:text-amber-400">
                    This answer hit the length limit and ends early —{' '}
                    <button
                      onClick={() => submit(currentQuestion, conceptSeed ?? undefined, { fresh: true })}
                      className="underline underline-offset-2 hover:text-amber-900 dark:hover:text-amber-300"
                    >
                      regenerate
                    </button>{' '}
                    for a complete one.
                  </p>
                )}
              </div>
            ) : (
              <div className="pb-2">
                {signInWall ? (
                  <p className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed">
                    {signInWall}
                  </p>
                ) : error ? (
                  <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                    {offline ? 'Live AI is unavailable in this preview. You can still search the archive or open a prepared answer.' : <>Couldn&rsquo;t finish this answer. {error}</>}
                  </p>
                ) : answer?.content && firstSentences(briefOf(answer.content), !isLoading && !stopped) ? (
                  <p className="font-serif text-[1.125rem] leading-[1.55] text-gray-900 dark:text-gray-100 line-clamp-6 sm:line-clamp-4">
                    {firstSentences(briefOf(answer.content), !isLoading && !stopped)}
                  </p>
                ) : stopped ? (
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    {hasSubstance(answer?.content)
                      ? 'Stopped before the answer was finished. Read what was written, or retry.'
                      : 'Stopped before an answer was written.'}
                  </p>
                ) : (
                  <div className="space-y-2.5 pt-1.5 motion-safe:animate-pulse" aria-hidden>
                    <div className="h-3.5 bg-gray-200 dark:bg-gray-800 rounded w-full" />
                    <div className="h-3.5 bg-gray-200 dark:bg-gray-800 rounded w-11/12" />
                    <div className="h-3.5 bg-gray-200 dark:bg-gray-800 rounded w-4/5" />
                  </div>
                )}
              </div>
            )}

            {!isLoading && <div className="mt-4 flex flex-wrap items-center gap-2 min-h-11">
              {signInWall && (
                <a
                  href={signInUrl(askHref)}
                  className="inline-flex items-center min-h-11 px-4 text-sm font-semibold bg-gray-900 dark:bg-white text-white dark:text-gray-900 hover:bg-gray-700 dark:hover:bg-gray-200 rounded-sm transition-colors"
                >
                  Sign in with Google
                </a>
              )}
              {ready && answer && !answer.truncated && (
                <>
                  <ShareAnswer key={'share' + currentQuestion + answer.content} question={currentQuestion} content={answer.content} studyNote={answer.studyNote} />
                  <BookmarkAnswer key={'save' + currentQuestion + answer.content} question={currentQuestion} content={answer.content} studyNote={answer.studyNote} />
                </>
              )}
              {ready && hasSubstance(answer?.content) && (
                <button
                  type="button"
                  aria-expanded={showFull}
                  onClick={() => setShowFull((v) => !v)}
                  className="min-h-11 px-2 text-sm font-medium text-[var(--ink-2)] underline underline-offset-4"
                >
                  {showFull ? 'Short answer' : 'Full answer'}
                </button>
              )}
              {offline && error && <Link href="/ask" onClick={e => { e.preventDefault(); newConversation(); }} className="text-sm text-[var(--accent)] underline min-h-11 inline-flex items-center">Browse prepared answers →</Link>}
              {(stopped || error || signInWall) && sessionQs.length > 0 && (
                <button type="button" className="text-sm text-[var(--accent)] underline min-h-11"
                  onClick={() => submit(sessionQs[sessionQs.length - 1])}>← Previous answer</button>
              )}
              {(stopped || (error && !offline)) ? (
                <button
                  type="button"
                  disabled={coolingDown}
                  onClick={() => submit(
                    currentQuestion,
                    conceptSeed ?? undefined,
                    { manualRetry: true, fresh: error ? failedFreshRef.current : !!answer?.content },
                  )}
                  className="min-h-11 px-4 text-sm font-medium border border-gray-300 dark:border-gray-600 text-gray-800 dark:text-gray-200 hover:border-gray-900 dark:hover:border-gray-200 rounded-sm transition-colors disabled:opacity-40"
                >
                  {coolingDown ? 'Waiting a moment…' : 'Retry'}
                </button>
              ) : null}
            </div>}
          </section>

          {ready && answer?.tutor && !answer.truncated && <TutorControls key={currentQuestion + answer.content} question={currentQuestion} content={answer.content} details={answer.tutor} />}
          {!isLoading && !signInWall && composer}
          {ready && !!citedTexts.length && (
            <section aria-label="Cited texts" className="mb-7">
              <h2 className="uppercase text-[13px] tracking-widest text-[var(--ink-2)] mb-2">Read the originals</h2>
              <ul className="border-t border-[var(--hairline)]">
                {citedTexts.slice(0,2).map(c => <li key={c.href} className="border-b border-[var(--hairline)]">
                  <Link href={c.href} data-search-action="ux:citation" prefetch={false}
                    className="flex justify-between items-center min-h-12 py-2 gap-4 text-[var(--accent)] font-serif text-lg leading-snug hover:underline [overflow-wrap:anywhere]">
                    {c.title}<span aria-hidden>→</span>
                  </Link>
                </li>)}
              </ul>
              {citedTexts.length > 2 && (
                <details className="text-sm text-[var(--accent)]">
                  <summary className="cursor-pointer py-3">All {citedTexts.length} cited texts</summary>
                  {citedTexts.slice(2).map(c => <Link key={c.href} href={c.href} prefetch={false} data-search-action="ux:citation" className="block min-h-11 py-2 hover:underline">{c.title}</Link>)}
                </details>
              )}
            </section>
          )}
          {ready && !!concepts.length && (
            <section className="mb-7" aria-label="Related concepts">
              <h2 className="uppercase tracking-widest text-[13px] text-[var(--ink-2)]">Related concepts</h2>
              <div className="flex flex-wrap gap-x-5">
                {concepts.map(c => <Link key={c.slug} prefetch={false} href={'/concepts/' + c.slug}
                  className="inline-flex items-center min-h-11 font-serif text-lg text-[var(--accent)] hover:underline">{c.title} →</Link>)}
              </div>
            </section>
          )}

          {!isLoading && <>
          {answer?.passages && answer.passages.length > 0 && (
            <div className="mb-8">
              <h3 className="font-serif text-2xl mb-3">AI-selected excerpts</h3>
              <div className={RESULT_LIST}>
                {answer.passages.map((p, i) => (
                  <div
                    key={i}
                    className="py-5 border-b border-gray-200 dark:border-gray-700"
                  >
                    <blockquote className={RESULT_TEXT}>
                      &ldquo;{highlightQuery(p.quote, currentQuestion)}&rdquo;
                    </blockquote>
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <Link href={p.href} className="group inline-flex items-center gap-2 min-w-0 max-w-full">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium flex-shrink-0 ${SOURCE_COLORS[p.slug.split('-')[0]] || 'bg-gray-100 text-gray-600'}`}>
                          {p.source}
                        </span>
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors truncate">
                          {p.title}
                        </span>
                        <span className="text-xs text-gray-400 dark:text-gray-500 group-hover:text-blue-500 flex-shrink-0">Read in context →</span>
                      </Link>
                      {p.verified === true && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700 dark:text-emerald-400 flex-shrink-0" title="Confirmed word-for-word against the archive">
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M20 6L9 17l-5-5" /></svg>
                          verbatim
                        </span>
                      )}
                      {p.verified === false && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-gray-500 dark:text-gray-400 flex-shrink-0" title="Couldn’t be matched word-for-word against the archive — open the source to verify">
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /></svg>
                          unconfirmed
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {pair && !isSnapshot && (
            <div className="grid grid-cols-2 gap-4 mb-4 border-b border-[var(--hairline)]">
              {pair.map((term, i) => <Mentions key={i} compact term={term} />)}
            </div>
          )}

          {!!excerpts?.length && (
            <section aria-label="Related excerpts" className="mb-8">
              <h3 className="font-serif text-2xl mb-3">Related excerpts</h3>
              <div className={RESULT_LIST}>
                {visibleExcerpts?.map(x => {
                  const quoteHref = passageHref(x.slug, x.anchor, x.text) + '#' + x.anchor;
                  const cited = answer?.content.includes('](/post/' + x.slug + '#' + x.anchor + ')');
                  return (
                    <div
                      key={x.slug + '#' + x.anchor + x.text}
                      className="min-w-0 py-5 border-b border-gray-200 dark:border-gray-700"
                    >
                      <div className={RESULT_META}>
                        <span className={RESULT_TAG}>
                          {SOURCE_LABELS[x.source] || x.source || sourceFromSlug(x.slug)}
                        </span>
                        {cited && <span className="text-[13px] text-[var(--accent)]">Cited in this answer</span>}
                        {x.curated && !cited && <span className="text-[13px] text-[var(--accent)]">Glossary source</span>}
                      </div>
                      <Link href={quoteHref} onClick={() => rememberPassage(x.slug, x.text)} className={`group block ${RESULT_TITLE}`}>
                        {x.title}
                      </Link>
                      <div className="py-1">
                        {/* Plain text, deliberately selectable — the quote is
                            NOT a link so copy/paste works on every device.
                            Query words are marked so the reader sees at a
                            glance why this passage surfaced. */}
                        <blockquote
                          className="font-serif text-[1.1875rem] leading-[1.5] text-gray-900 dark:text-gray-100 my-3 first:mt-0 last:mb-0 break-words select-text cursor-text"
                        >
                          {highlightQuery(x.text, term ?? currentQuestion)}
                        </blockquote>
                      </div>
                      <ExcerptControls passage={x} query={term ?? currentQuestion} href={quoteHref} />
                    </div>
                  );
                })}
              </div>
              {!expandedExcerpts && excerpts.length > 2 && (
                <button
                  type="button"
                  className="min-h-11 mt-2 text-sm font-medium text-[var(--accent)] hover:underline"
                  onClick={() => {
                    setExpandedExcerpts(true);
                    logAction('more-excerpts');
                  }}
                >
                  Show {excerpts.length - 2} more {excerpts.length === 3 ? 'excerpt' : 'excerpts'}
                </button>
              )}
            </section>
          )}

          {!!answer?.tutor && !!(answer.tutor.sources.length + answer.tutor.whole.length) && (
            <details className="mb-6">
              <summary className="cursor-pointer text-sm text-[var(--ink-2)] py-3">View supporting material</summary>
              {answer.tutor.sources.filter(x => safeArchiveHref(x.url)).map((source,i) => (
                <Link key={i} href={source.url} className="block border-t border-[var(--hairline)] py-3">
                  <span className="font-serif text-lg text-[var(--accent)]">{source.title}</span>
                  <span className="block text-sm text-[var(--ink-2)]">{source.snippet}…</span>
                </Link>
              ))}
              {answer.tutor.whole.filter(x => safeArchiveHref(x.url)).map((source,i) => (
                <Link key={i} href={source.url} className="block py-2 text-sm text-[var(--accent)]">Read in full · {source.title} →</Link>
              ))}
            </details>
          )}
          {!error && topPosts.length > 0 && (
            <details className="mb-6">
              <summary className="cursor-pointer text-sm text-[var(--ink-2)] py-3">More from the archive</summary>
              {topPosts.map((src,j) => (
                <Link key={j} href={'/post/' + src.slug} className="block border-t border-[var(--hairline)] py-3">
                  <span className="font-serif text-lg text-[var(--accent)]">{src.title}</span>
                  <span className="block text-sm text-[var(--ink-2)]">{src.snippet}</span>
                </Link>
              ))}
            </details>
          )}
          {ready && !!answer?.followUps?.length && (
            <section className="mb-6">
              <h2 className="uppercase text-[13px] tracking-widest text-[var(--ink-2)] mb-2">Continue the conversation</h2>
              {answer.followUps.map(q => (
                <button key={q} onClick={() => submit(q)} className="block min-h-11 w-full py-3 text-left border-t border-[var(--hairline)] text-[var(--accent)] font-serif text-lg hover:underline">{q}</button>
              ))}
            </section>
          )}
          {ready && (
            <Link prefetch={false} href={`/begin?text=${encodeURIComponent(currentQuestion.slice(0, 300))}#generate`}
              className="inline-flex items-center min-h-11 text-sm text-[var(--accent)] hover:underline">Build a reading path from this question →</Link>
          )}
          </>}
          {showNamesHint && !isLoading && <Link className="block text-sm text-[var(--ink-2)] mt-6" href="/names">Book of Names →</Link>}
        </div>
      )}
    </main>
  );
}
