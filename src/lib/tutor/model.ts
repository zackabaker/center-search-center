// The tutor's model call, kept thin on purpose: the prepared material (index,
// prompt, the material chosen for a question) is the asset, and this file is
// the only place that knows which vendor reads it. To try another provider,
// implement streamTutor against the same TutorRequest and nothing else changes.
import Anthropic from '@anthropic-ai/sdk';

export interface TutorRequest {
  /** Stable blocks, in order; each is cached up to and including itself. */
  stable: string[];
  messages: { role: 'user' | 'assistant'; content: string }[];
  /** Ways of looking again in the archive (src/lib/tutor/turn.ts). Omit for a single pass. */
  tools?: {
    defs: { name: string; description: string; input_schema: Record<string, unknown> }[];
    run: (name: string, input: Record<string, unknown>) => Promise<string>;
  };
}
export type TutorEvent =
  | { type: 'text'; text: string }
  | {
      type: 'done';
      model: string;
      stop: string | null;
      usage: { input: number; cacheWrite: number; cacheRead: number; output: number };
      /** What the tutor fetched before answering, if anything. */
      looked: string[];
    };

export const TUTOR_MODEL = process.env.TUTOR_MODEL || 'claude-opus-5-5';
// Medium, by the owner's choice after the first eval (2026-11-19): about eight
// seconds sooner to the first word than high, with no visible loss in the
// answers.
const EFFORT = process.env.TUTOR_EFFORT || 'medium';
const MAX_TOKENS = 16000;
const MAX_LOOKS = 3; // rounds in which the tutor may fetch more before it must answer
// Words written in a round that ends by fetching more are a preamble, not the
// answer, so a round's first words are held back until it is clearly prose.
const HOLD_CHARS = 400;

const anthropic = new Anthropic();

export async function* streamTutor(req: TutorRequest, opts: { effort?: string; maxTokens?: number } = {}): AsyncGenerator<TutorEvent> {
  // The stable blocks (index, Introduction, prompt: about 70,000 tokens) and
  // the material chosen for this question are cached for five minutes: a
  // follow-up or a second look reads them at a tenth of the price. There is no
  // long-lived cache to keep warm. `fallbacks` re-runs a declined request on
  // another model inside the same call. It is newer than this SDK's types,
  // hence the cast.
  type Params = Parameters<typeof anthropic.beta.messages.stream>[0];
  const messages: { role: 'user' | 'assistant'; content: unknown }[] = req.messages.map((m, i) =>
    i === req.messages.length - 1 && m.role === 'user'
      ? { role: m.role, content: [{ type: 'text', text: m.content, cache_control: { type: 'ephemeral' } }] }
      : m,
  );
  const usage = { input: 0, cacheWrite: 0, cacheRead: 0, output: 0 };
  const looked: string[] = [];
  let model = TUTOR_MODEL;
  let stop: string | null = null;

  for (let round = 0; ; round++) {
    const mayLook = !!req.tools && round < MAX_LOOKS;
    const stream = anthropic.beta.messages.stream({
      model: TUTOR_MODEL,
      max_tokens: opts.maxTokens ?? MAX_TOKENS,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: opts.effort ?? EFFORT },
      system: req.stable.map((text) => ({ type: 'text', text, cache_control: { type: 'ephemeral' } })),
      // The definitions stay on the last round so earlier calls still parse;
      // tool_choice none makes it answer.
      ...(req.tools ? { tools: req.tools.defs, ...(mayLook ? {} : { tool_choice: { type: 'none' } }) } : {}),
      messages,
    } as unknown as Params);

    let held = '';
    let flowing = !mayLook;
    for await (const event of stream) {
      if (event.type !== 'content_block_delta' || event.delta.type !== 'text_delta') continue;
      if (flowing) { yield { type: 'text', text: event.delta.text }; continue; }
      held += event.delta.text;
      if (held.length >= HOLD_CHARS) { flowing = true; yield { type: 'text', text: held }; held = ''; }
    }
    const final = await stream.finalMessage();
    model = final.model;
    stop = final.stop_reason;
    usage.input += final.usage.input_tokens;
    usage.cacheWrite += final.usage.cache_creation_input_tokens ?? 0;
    usage.cacheRead += final.usage.cache_read_input_tokens ?? 0;
    usage.output += final.usage.output_tokens;

    const calls = final.content.filter((b) => b.type === 'tool_use') as { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> }[];
    if (stop !== 'tool_use' || !req.tools || !calls.length) {
      if (held) yield { type: 'text', text: held };
      break;
    }
    // A short preamble before a fetch is dropped; if prose was already
    // flowing, the answer simply continues after the fetch.
    messages.push({ role: 'assistant', content: final.content });
    const results = [];
    for (const c of calls) {
      looked.push(`${c.name}: ${JSON.stringify(c.input).slice(0, 200)}`);
      let content: string;
      try { content = await req.tools.run(c.name, c.input); } catch { content = 'That lookup failed.'; }
      results.push({ type: 'tool_result', tool_use_id: c.id, content });
    }
    messages.push({ role: 'user', content: results });
  }
  yield { type: 'done', model, stop, usage, looked };
}

/** Dollars for one answer at Opus 5.5 / Sonnet 5.5 list prices (five-minute cache writes cost a quarter more than input). */
export function tutorCost(model: string, u: { input: number; cacheWrite: number; cacheRead: number; output: number }): number {
  const sonnet = /sonnet/.test(model);
  const inPrice = sonnet ? 2 : 4;
  const outPrice = sonnet ? 10 : 20;
  return (u.input * inPrice + u.cacheWrite * inPrice * 1.25 + u.cacheRead * inPrice * 0.1 + u.output * outPrice) / 1e6;
}
