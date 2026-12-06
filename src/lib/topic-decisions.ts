import { getKV } from './kv';

// The owner's keep / drop calls on curated topics (owner direction,
// 2026-12-05): a topic goes on the site at once, and the owner ticks ✓ or ✗
// on it. A dropped topic leaves the index, its page, the sitemap and search.
// Stored as one hash, topic id → 'keep' | 'drop'.

export type TopicDecision = 'keep' | 'drop';
export const TOPIC_DECISIONS_KEY = 'topics:decision';

export async function topicDecisions(): Promise<Record<string, TopicDecision>> {
  try {
    const kv = getKV();
    if (!kv) return {};
    return (await kv.hgetall<Record<string, TopicDecision>>(TOPIC_DECISIONS_KEY)) ?? {};
  } catch {
    return {};
  }
}

export async function droppedTopicIds(): Promise<Set<string>> {
  const d = await topicDecisions();
  return new Set(Object.keys(d).filter((id) => d[id] === 'drop'));
}
