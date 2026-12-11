// The owner's edits to the talk at /intro-center-study-zack-baker.
// The talk's paragraphs and headings are keyed blocks (src/data/talk-intro.json,
// written once from the page source by scripts/talk/extract.py). An edit is
// the block's new text, kept in the store under its key; a block with no edit
// renders exactly as the page source has it. Edited on the owner-only page
// /intro-center-study-zack-baker/edit.
import { cache } from 'react';
import { getKV } from './kv';
import DATA from '@/data/talk-intro.json';

export const TALK_EDITS_KEY = 'talk:intro:edits'; // published: what the public page shows
export const TALK_DRAFT_KEY = 'talk:intro:draft'; // the owner's working draft, private until published
export const TALK_PATH = '/intro-center-study-zack-baker';

export type TalkLink = {
  kind: 'term' | 'q' | 'link' | 'a';
  href?: string; defKey?: string; title?: string; slug?: string; q?: string; target?: string;
};
export type TalkBlock = { id: string; kind: 'p' | 'h2' | 'marker'; text: string; links?: TalkLink[] };

export const TALK_BLOCKS = (DATA as { blocks: TalkBlock[] }).blocks;
const BY_ID = new Map(TALK_BLOCKS.map((b) => [b.id, b]));
export const talkBlock = (id: string) => BY_ID.get(id);

async function read(key: string): Promise<Record<string, string>> {
  try {
    const kv = getKV();
    if (!kv) return {};
    const raw = (await kv.hgetall<Record<string, unknown>>(key)) ?? {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw)) if (BY_ID.has(k) && v != null) out[k] = String(v);
    return out;
  } catch {
    return {};
  }
}

/** Published edits by block key. Empty when the store is unreachable: the talk then reads as written in the source. */
export const talkEdits = cache(() => read(TALK_EDITS_KEY));
/** The owner's draft by block key. */
export const talkDraft = cache(() => read(TALK_DRAFT_KEY));

// Which of the two a render uses. One object per request; the owner-only
// preview page sets `draft` before rendering the talk.
export const talkView = cache(() => ({ draft: false }));
