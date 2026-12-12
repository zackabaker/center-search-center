// Fixed counters only, shared with the ingest allowlist.
export const readingSteps = {
  essay: 'Text → another text',
  lookup: 'Text → concept',
  primary: 'Concept → text',
  path: 'Reading path → text',
  topic: 'Topic → text',
  intro: 'Introduction → text',
  reading: 'Source reading → text',
  search: 'Search → text',
  answer: 'Ask → text',
};
export function readingStep(from: string, to: string): keyof typeof readingSteps | null {
  if (from === to) return null;
  if (from.startsWith('/post/') && to.startsWith('/concepts/')) return 'lookup';
  if (!to.startsWith('/post/')) return null;
  if (from.startsWith('/post/')) return 'essay';
  if (from.startsWith('/concepts/')) return 'primary';
  if (from.startsWith('/topics/')) return 'topic';
  if (from.startsWith('/guide/reading-paths/') || from.startsWith('/begin/')) return 'path';
  if (from === '/intro-center-study-zack-baker') return 'intro';
  if (from.startsWith('/generative-anthropology/')) return 'reading';
  if (from === '/search') return 'search';
  if (from === '/ask') return 'answer';
  return null;
}
