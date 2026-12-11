// The owner's edits to the talk at /intro-center-study-zack-baker.
// The talk's paragraphs and headings are keyed blocks (src/data/talk-intro.json,
// written once from the page source by scripts/talk/extract.py). An edit is
// the block's new text, kept in the store under its key; a block with no edit
// renders exactly as the page source has it. Edited on the owner-only page
// /intro-center-study-zack-baker/edit.
import { cache } from 'react';
import { getKV } from './kv';
import DATA from '@/data/talk-intro.json';

export const TALK_EDITS_KEY = 'talk:intro:edits';
export const TALK_PATH = '/intro-center-study-zack-baker';

export type TalkLink = {
  kind: 'term' | 'q' | 'link' | 'a';
  href?: string; defKey?: string; title?: string; slug?: string; q?: string; target?: string;
};
export type TalkBlock = { id: string; kind: 'p' | 'h2' | 'marker'; text: string; links?: TalkLink[] };

export const TALK_BLOCKS = (DATA as { blocks: TalkBlock[] }).blocks;
const BY_ID = new Map(TALK_BLOCKS.map((b) => [b.id, b]));
export const talkBlock = (id: string) => BY_ID.get(id);

/** Edited text by block key. Empty when the store is unreachable: the talk then reads as written in the source. */
export const talkEdits = cache(async (): Promise<Record<string, string>> => {
  try {
    const kv = getKV();
    if (!kv) return {};
    const raw = (await kv.hgetall<Record<string, unknown>>(TALK_EDITS_KEY)) ?? {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw)) if (BY_ID.has(k) && v != null) out[k] = String(v);
    return out;
  } catch {
    return {};
  }
});
