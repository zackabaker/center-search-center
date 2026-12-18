// Mends an answer's links while it streams, before the reader sees them.
//
// The tutor quotes a passage and links the paragraph it came from. Two slips
// can be put right without asking the model anything, because the archive
// itself says where the words are:
//
//   - a link to a range of paragraphs (#p-16–17), which opens nothing, becomes
//     a link to the first of them;
//   - a quotation linked to the wrong paragraph is re-linked to the paragraph
//     that holds it: in the same text if it is there, otherwise in the text
//     the archive's search finds it in (the link's title changes with it).
//
// A quotation found nowhere is left as written; checkAnswer still reports it.
// Only a link in the making is held back (a few dozen characters), so the
// answer streams as before.
import type { TutorEvent } from './model';
import { postBySlug } from './context';
import { tutorRetrieve } from './retrieve';
import { normQuote, quotePieces, resolveLink } from './verify';

// A link still being written: "[", "[Title", "[Title]", "[Title](/post/slug#p-1".
const PARTIAL = /^\[[^\]\n]{0,300}(?:\](?:\((?:\/[^)\s]{0,300})?)?)?$/;
const QUOTE_BEFORE = /["“]([^"“”]{20,900})["”][\s,.;:]*\(?\s*$/;
const TAIL = 1200; // enough of what was already sent to hold the longest checked quotation

/** The paragraph of `paras` (1-based) holding every piece, alone or with the next one; null if none does. */
function locate(paras: string[], pieces: string[]): number | null {
  const normed = paras.map(normQuote);
  const has = (t: string) => pieces.every((p) => t.includes(p));
  for (let i = 0; i < normed.length; i++) if (has(normed[i])) return i + 1;
  for (let i = 0; i + 1 < normed.length; i++) if (has(`${normed[i]} ${normed[i + 1]}`)) return i + 1;
  return null;
}

/** A range or a list of paragraphs (#p-16–17) opens nothing: keep the first. */
const firstParagraph = (href: string) => href.replace(/(#p-\d+)[^\d\s)]+\d[^)\s]*$/, '$1');

/** One finished link, mended if it needs it. `before` is the text that led up to it. */
export function mendLink(title: string, href: string, before: string): string {
  const same = `[${title}](${href})`;
  if (!href.startsWith('/post/')) return same;
  const single = firstParagraph(href);
  const path = single.replace(/#.*$/, '');
  const text = resolveLink(path);
  if (!text) return same; // no such text: nothing to mend it to
  const r = resolveLink(single); // null when the paragraph number is past the end
  const quote = QUOTE_BEFORE.exec(before)?.[1];
  const pieces = quote ? quotePieces(quote) : [];
  if (!pieces.length) return r ? `[${title}](${single})` : `[${title}](${path})`;
  if (r && r.n === null) return `[${title}](${single})`;
  if (r && r.n !== null) {
    const near = normQuote(r.paras.slice(Math.max(0, r.n - 2), r.n + 1).join(' '));
    if (pieces.every((p) => near.includes(p))) return `[${title}](${single})`;
  }
  const here = locate(text.paras, pieces);
  if (here) return `[${title}](${path}#p-${here})`;
  // Not in the cited text: the archive's search, on the quotation's own words.
  for (const hit of tutorRetrieve(quote!, null, { limit: 8, perText: 1 })) {
    const other = resolveLink(`/post/${hit.slug}`);
    const n = other && locate(other.paras, pieces);
    if (n) return `[${postBySlug(hit.slug)?.title ?? title}](/post/${hit.slug}#p-${n})`;
  }
  return r ? `[${title}](${single})` : `[${title}](${path})`;
}

// A quotation that runs across paragraphs is cited with several links in a
// row ("…" ([Title](/post/x#p-3), [p-4](/post/x#p-4))). Such a run is judged
// together, as checkAnswer judges it, and only its ranges are tidied.
const RUN = /^\[[^\]\n]{1,300}\]\(\/[^)\s]{1,300}\)(?:\s*(?:,|and)\s*\[[^\]\n]{1,300}\]\(\/[^)\s]{1,300}\))*/;
const MORE_COMING = /^\s*(?:,|a|an|and)?\s*(?:\[[^\]\n]{0,300}(?:\](?:\((?:\/[^)\s]{0,300})?)?)?)?$/;

function mendRun(run: string, before: string): string {
  const links = [...run.matchAll(/\[([^\]\n]{1,300})\]\((\/[^)\s]{1,300})\)/g)];
  if (links.length === 1) return mendLink(links[0][1], links[0][2], before);
  return run.replace(/\((\/post\/[^)\s]+)\)/g, (_, href: string) => `(${firstParagraph(href)})`);
}

/** The tutor's events with every link mended as it completes. */
export async function* repairLinks(events: AsyncGenerator<TutorEvent>): AsyncGenerator<TutorEvent> {
  let pending = '';
  let sent = '';
  const out = (text: string): TutorEvent => {
    sent = (sent + text).slice(-TAIL);
    return { type: 'text', text };
  };
  // Sends everything in `pending` that is settled. Until `last`, a link still
  // being written, or one that may yet be followed by another, is kept back.
  function* settle(last: boolean): Generator<TutorEvent> {
    for (;;) {
      const at = pending.indexOf('[');
      if (at < 0) { if (pending) yield out(pending); pending = ''; return; }
      if (at > 0) { yield out(pending.slice(0, at)); pending = pending.slice(at); }
      const run = RUN.exec(pending)?.[0];
      if (run) {
        if (!last && MORE_COMING.test(pending.slice(run.length))) return;
        let mended = run;
        try { mended = mendRun(run, sent); } catch { /* send it as written */ }
        yield out(mended);
        pending = pending.slice(run.length);
        continue;
      }
      if (!last && PARTIAL.test(pending)) return;
      yield out('['); // not a link after all
      pending = pending.slice(1);
    }
  }
  for await (const ev of events) {
    if (ev.type === 'text') { pending += ev.text; yield* settle(false); continue; }
    yield* settle(true);
    yield ev;
  }
  yield* settle(true);
}
