// What the tutor is handed with one question. The tutor does not hold the
// archive in advance (it used to carry a 150-text canon, reloaded at about
// $6.75 after every quiet hour); it is given material chosen for the question:
//
//   1. the concepts the question touches: those it names, the nearest by
//      meaning, and their neighbours (tutor/dossiers.json, built by
//      scripts/build-tutor-dossiers.ts);
//   2. the paragraphs of those concepts' dossiers, weighed by how close each
//      is to the question, fused with a search of the whole archive;
//   3. the texts where that material concentrates, in full, and the remaining
//      paragraphs with the two before and after.
//
// Checked on 12 eval questions against the whole-canon tutor, 2026-12-18
// (tutor/eval-runs/dossier-12*.json). One definition, used by the site's
// endpoints and the command-line scripts.
import { splitPostParagraphs } from '../post-paragraphs';
import { dot } from '../vecmath';
import { estTokens, postBySlug, renderWholeText } from './context';
import { paragraphVector, tutorRetrieve, type TutorHit } from './retrieve';
import dossierList from '../../../tutor/dossiers.json';

// Tokens of chosen material per question, by the rough count in estTokens
// (the model's own count runs about 1.4 times higher).
const BUDGET = 70_000;
const WHOLE_SHARE = 0.65; // of the budget, spent on texts in full
const MAX_WHOLE = 14;
const PAD = 2; // paragraphs kept before and after a chosen one
const CHATTER = new Set(['twitter', 'reddit']);

export interface TutorTurnContext {
  content: string; // the user message as the model sees it
  hits: TutorHit[]; // the closest paragraphs to the question itself: shown as sources, logged
  whole: { slug: string; title: string }[];
  strength: string;
  concepts: string[];
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

// `core` marks the site's own defined concepts (glossary terms, concept pages);
// the rest come from the archive map and tutor/concepts-extra.json.
interface Dossier { slug: string; term: string; names: string[]; core: boolean; texts: number; near: string[]; v: Float32Array; passages: string[] }
type DossierRow = { slug: string; term: string; also?: string[]; core: boolean; texts: number; near: string[]; vec: number[]; passages: string[] };
const DOSSIERS: Dossier[] = (dossierList as DossierRow[]).map((d) => ({
  slug: d.slug, term: d.term, core: d.core, texts: d.texts, near: d.near, v: Float32Array.from(d.vec), passages: d.passages,
  // The names a question may use for it: the term, each side of an "A / B" term, other spellings.
  names: [...(d.core ? d.term.split('/') : [d.term]), ...(d.also ?? []), ...(d.also ?? []).map((x) => norm(x).replace(/ /g, ''))]
    .map((part) => norm(part.replace(/^the /i, '')))
    .filter((t) => t.length > 3 || (t.length > 2 && !!d.also?.length)),
}));
const BY_SLUG = new Map(DOSSIERS.map((d) => [d.slug, d]));


const _paras = new Map<string, string[]>();
function parasOf(slug: string): string[] {
  let p = _paras.get(slug);
  if (!p) {
    const post = postBySlug(slug);
    p = post ? splitPostParagraphs(post.content) : [];
    _paras.set(slug, p);
  }
  return p;
}

/** Chosen paragraphs with their neighbours, numbered, runs of adjacent paragraphs joined. */
export function renderPassages(items: { slug: string; n: number }[], pad: number): string {
  const per = new Map<string, Set<number>>();
  for (const h of items) {
    const max = parasOf(h.slug).length;
    const set = per.get(h.slug) ?? new Set<number>();
    for (let n = Math.max(1, h.n - pad); n <= Math.min(max, h.n + pad); n++) set.add(n);
    per.set(h.slug, set);
  }
  const out: string[] = [];
  for (const [slug, set] of per) {
    const post = postBySlug(slug);
    if (!post) continue;
    const ps = parasOf(slug);
    const year = post.date ? new Date(post.date).getFullYear() : NaN;
    let run: number[] = [];
    const flush = () => {
      if (!run.length) return;
      out.push(
        `<passage title=${JSON.stringify(post.title)} url="/post/${slug}"${Number.isFinite(year) && year > 1990 ? ` year="${year}"` : ''}>\n` +
        run.map((n) => `[p-${n}] ${ps[n - 1].trim()}`).join('\n\n') + '\n</passage>',
      );
      run = [];
    };
    for (const n of [...set].sort((a, b) => a - b)) {
      if (run.length && n !== run[run.length - 1] + 1) flush();
      run.push(n);
    }
    flush();
  }
  return out.join('\n\n');
}

/**
 * The concepts a question is about, each with a weight: a core concept it
 * names 1, as does any concept named by a phrase or a special spelling; a
 * concept named by one ordinary word 0.7 (0.45 when few texts use it, so
 * "city" or "binary" does not steer the answer),
 * the nearest by meaning 0.9 down, and neighbours a third of their source.
 */
function conceptsInPlay(query: string, vec: Float32Array | null): Map<string, number> {
  const play = new Map<string, number>();
  // "… in Center Study" names the field, not the concept of the center.
  const q = ` ${norm(query).replace(/\bcenter study\b/g, ' ')} `;
  for (const d of DOSSIERS) {
    const hit = d.names.find((t) => q.includes(d.core ? ` ${t}` : ` ${t} `));
    if (!hit) continue;
    const specific = hit.includes(' ') || hit !== norm(d.term); // a phrase, or one of its other spellings
    play.set(d.slug, d.core || specific ? 1 : d.texts >= 5 ? 0.7 : 0.45);
  }
  if (vec) {
    DOSSIERS.map((d) => [d.slug, dot(vec, d.v)] as const)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .forEach(([slug], i) => play.set(slug, Math.max(play.get(slug) ?? 0, 0.9 - i * 0.1)));
  }
  for (const [slug, w] of [...play]) {
    for (const n of BY_SLUG.get(slug)!.near) if (BY_SLUG.has(n) && !play.has(n)) play.set(n, w * 0.35);
  }
  return play;
}

export function buildTurn(
  message: string,
  query: string,
  vec: Float32Array | null,
  opts: { lookAgain?: boolean } = {},
): TutorTurnContext {
  const play = conceptsInPlay(query, vec);

  // Every candidate paragraph, scored by the search for the question and by
  // its place in the dossiers of the concepts in play.
  const score = new Map<string, { slug: string; n: number; s: number }>();
  tutorRetrieve(query, vec, { limit: 250, perText: 12 }).forEach((h, i) => {
    score.set(h.key, { slug: h.slug, n: h.n, s: 1.5 / (20 + i) });
  });
  for (const [slug, w] of play) {
    BY_SLUG.get(slug)!.passages.forEach((key, i) => {
      const at = key.lastIndexOf('#');
      const pSlug = key.slice(0, at);
      const n = Number(key.slice(at + 1));
      if (n < 1 || n > parasOf(pSlug).length) return; // the text has changed since the dossier was built
      const pv = vec ? paragraphVector(key) : null;
      const close = vec && pv ? Math.max(0, dot(vec, pv)) : 0.3;
      const f = score.get(key) ?? { slug: pSlug, n, s: 0 };
      f.s += (w * (0.4 + close)) / (20 + i);
      score.set(key, f);
    });
  }
  const ranked = [...score.values()].sort((a, b) => b.s - a.s);

  // Texts in full where the material concentrates, then the rest as passages.
  const perText = new Map<string, number>();
  for (const h of ranked.slice(0, 120)) {
    if (CHATTER.has(postBySlug(h.slug)?.source ?? '')) continue;
    perText.set(h.slug, (perText.get(h.slug) ?? 0) + h.s);
  }
  const whole: { slug: string; title: string; text: string }[] = [];
  let spent = 0;
  for (const [slug] of [...perText.entries()].sort((a, b) => b[1] - a[1])) {
    if (whole.length >= MAX_WHOLE) break;
    const post = postBySlug(slug);
    if (!post) continue;
    const text = renderWholeText(post);
    const cost = estTokens(text);
    if (spent + cost > BUDGET * WHOLE_SHARE) continue;
    spent += cost;
    whole.push({ slug, title: post.title, text });
  }
  const inFull = new Set(whole.map((w) => w.slug));
  const picks: { slug: string; n: number }[] = [];
  for (const h of ranked) {
    if (spent >= BUDGET) break;
    if (inFull.has(h.slug)) continue;
    picks.push(h);
    spent += 330;
  }

  // How strongly the archive matched the question itself, as before.
  const hits = tutorRetrieve(query, vec, { limit: 18, perText: 2 });
  const cosines = hits.map((h) => h.cosine ?? 0);
  const strength =
    `closest match by meaning ${vec ? Math.max(0, ...cosines).toFixed(2) : 'unavailable'}` +
    `; ${cosines.filter((c) => c >= 0.62).length} of ${hits.length} paragraphs match closely` +
    `; ${hits.filter((h) => h.keywordRank !== null && h.keywordRank <= 20).length} match strongly on wording`;
  const concepts = [...play].filter(([, w]) => w >= 0.5).map(([slug]) => BY_SLUG.get(slug)!.term);

  const content =
    `<archive_match strength="${strength}">\n` +
    'How to read the strength: a closest match near 0.70 or above with several close paragraphs means the archive ' +
    'treats this directly; around 0.60 or below with few close paragraphs usually means it does not, whatever ' +
    'words happen to overlap.\n</archive_match>\n\n' +
    (concepts.length ? `<concepts note="index terms this question touches; their rows are in the index">${concepts.join('; ')}</concepts>\n\n` : '') +
    (whole.length
      ? `<texts_in_full note="the texts where those concepts and this question are treated most fully">\n${whole.map((w) => w.text).join('\n\n')}\n</texts_in_full>\n\n`
      : '') +
    `<passages note="from across the archive, each with the paragraphs around it">\n${renderPassages(picks, PAD)}\n</passages>\n\n` +
    (opts.lookAgain
      ? 'You can look again. If this material does not cover something the answer needs (a neighbouring concept, the ' +
        'other side of a comparison, a text the index names as the fullest treatment), use `search_archive` or ' +
        '`read_text` to fetch it before you write any of the answer. What they return counts as shown to you. Use ' +
        'them only when there is a real gap, and at most three times.\n\n'
      : '') +
    `The visitor writes:\n${message}`;
  return { content, hits, whole: whole.map(({ slug, title }) => ({ slug, title })), strength, concepts };
}

export const sourcesOf = (hits: TutorHit[]) =>
  hits.slice(0, 10).map((h) => ({ title: h.title, url: h.url, source: h.source, snippet: h.text.slice(0, 200) }));

/**
 * The tutor's two ways of looking again, for streamTutor. `embed` turns a
 * search into its meaning vector (the site's /api/embed, or the local model
 * in scripts); without one the search runs on wording alone.
 */
export function lookAgainTools(embed: (q: string) => Promise<Float32Array | null>) {
  return {
    defs: [
      {
        name: 'search_archive',
        description:
          'Search the whole archive by wording and meaning. Returns the best-matching passages, each with the ' +
          "paragraph before and after, numbered. Use a concept name or a short phrase in the archive's own vocabulary.",
        input_schema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] },
      },
      {
        name: 'read_text',
        description:
          'Read a text by its url (/post/<slug>), with numbered paragraphs. For a long text give from_paragraph and to_paragraph.',
        input_schema: {
          type: 'object',
          properties: { url: { type: 'string' }, from_paragraph: { type: 'integer' }, to_paragraph: { type: 'integer' } },
          required: ['url'],
        },
      },
    ],
    async run(name: string, input: Record<string, unknown>): Promise<string> {
      if (name === 'search_archive') {
        const q = String(input.query ?? '').slice(0, 300);
        if (!q.trim()) return 'Give a query.';
        return renderPassages(tutorRetrieve(q, await embed(q), { limit: 10, perText: 2 }), 1) || 'Nothing matched.';
      }
      if (name === 'read_text') {
        const slug = String(input.url ?? '').replace(/^.*\/post\//, '').replace(/[#?].*$/, '');
        const post = postBySlug(slug);
        if (!post) return 'No such text.';
        const ps = parasOf(slug);
        const from = Math.max(1, Number(input.from_paragraph) || 1);
        const to = Math.min(ps.length, Number(input.to_paragraph) || ps.length);
        let out = '';
        let n = from;
        for (; n <= to; n++) {
          const line = `[p-${n}] ${ps[n - 1].trim()}\n\n`;
          if (out.length + line.length > 45_000) break;
          out += line;
        }
        return `<text title=${JSON.stringify(post.title)} url="/post/${slug}" paragraphs="${from}-${n - 1} of ${ps.length}">\n${out}</text>`;
      }
      return 'Unknown tool.';
    },
  };
}
export type TutorTools = ReturnType<typeof lookAgainTools>;
