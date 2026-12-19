// One fixed vocabulary for ingestion, the visit timeline and daily reports.
// Never put a question, answer, history ID or private share token in an event.
export const searchActions = {
  'quote-copy': 'Copied a quotation with its source',
  'quote-link': 'Copied a passage link',
  'quote-image': 'Downloaded or shared a quote image',
  'quote-native': 'Completed device sharing of a passage',
  'quote-open': 'Interacted with a shared passage',
  'quote-save': 'Saved a shared passage to My Study',
  'quote-forward': 'Shared a passage again',
  'suggest-ai': 'Chose Explain in search',
  'suggest-essay': 'Chose an essay in search',
  'suggest-concept': 'Chose a concept in search',
  'suggest-passage': 'Chose a passage in search',
  'suggest-question': 'Chose a saved question in search',
  'concept-ai': 'Asked for a concept explanation',
  'directory-ai': 'Asked from the concept directory',
  'switch-exact': 'Switched to text search',
  'switch-similar': 'Switched to meaning search',
  'switch-answer': 'Switched to an AI answer',
  'preview': 'Opened a passage in context',
  'pin': 'Pinned a passage',
  'compare': 'Opened pinned passages',
  'copy-pins': 'Copied a passage link',
  'live': 'Received a new AI answer',
  'saved': 'Received a saved AI answer',
  'cached': 'Reused an answer in this browser',
  'followup': 'Asked a follow-up',
  'in-depth': 'Requested an in-depth answer',
  'bookmark-answer': 'Saved an answer to My Study',
  'remove-answer-bookmark': 'Removed a saved answer from My Study',
  'retry': 'Retried a failed or stopped answer',
  'regenerate': 'Requested a new version',
  'join-home': 'Started Google sign-in from Continue studying',
  'join-study': 'Started Google sign-in from My Study',
  'blocked': 'Reached the sign-in limit',
  'failed': 'Answer failed',
  'stopped': 'Stopped generation',
  'truncated': 'Answer reached the length limit',
  'more-excerpts': 'Expanded related excerpts',
  // Keep the previous reading controls recognizable in historical trails.
  'waiting': 'Opened passages while waiting',
  'sources': 'Opened answer passages',
  'return': 'Returned from passages to the answer',
  'history': 'Reopened a past answer',
  'share': 'Opened answer sharing',
  'link': 'Created an answer link',
  'copy-link': 'Copied an answer link',
  'copy-answer': 'Copied the full answer',
  'native': 'Completed the device share action',
  'share-failed': 'Could not create an answer link',
  'received': 'Opened a shared answer',
  'citation': 'Opened a cited text from a saved or shared answer',
} as const;

export type SearchAction = keyof typeof searchActions;
export type AnswerTiming = { firstMs: number; totalMs: number };

export function actionFor(ev: unknown): SearchAction | undefined {
  if (typeof ev !== 'string' || !ev.startsWith('ux:')) return;
  const key = ev.slice(3);
  if (Object.hasOwn(searchActions, key)) return key as SearchAction;
}

export function activityPath(path: string) {
  const bare = path.split(/[?#]/, 1)[0];
  return bare.startsWith('/ask/shared/') ? '/ask/shared' : bare;
}

export function timingFor(action: SearchAction | undefined, body: { firstMs?: unknown; totalMs?: unknown }): AnswerTiming | undefined {
  const { firstMs, totalMs } = body;
  if ((action === 'live' || action === 'saved') && typeof firstMs === 'number' && typeof totalMs === 'number'
    && firstMs >= 0 && totalMs >= firstMs && totalMs <= 600000) {
    return { firstMs: Math.round(firstMs), totalMs: Math.round(totalMs) };
  }
}

export function actionLabel(action: SearchAction, timing?: AnswerTiming) {
  return searchActions[action] + (timing ? ` · first text in ` + (timing.firstMs / 1000).toFixed(1) +
    's · complete in ' + (timing.totalMs / 1000).toFixed(1) + 's' : '');
}

export function actionTotals(days: Record<string, number>[]) {
  const sum = (key: string) => days.reduce((n, day) => n + (day['ev:ux:' + key] || 0), 0);
  const count = (...actions: SearchAction[]) => actions.reduce((n, k) => n + sum(k), 0);
  const timed = sum('live:timed');
  return {
    count,
    answers: count('live', 'saved'),
    first: timed ? sum('live:firstMs') / timed / 1000 : null,
    total: timed ? sum('live:totalMs') / timed / 1000 : null,
  };
}

export function answerBrief(days: Record<string, number>[]) {
  const { count, answers, first } = actionTotals(days);
  const bookmarks = count('bookmark-answer');
  const deep = count('in-depth');
  if (!answers && !bookmarks && !deep && !count('history', 'received', 'link', 'failed', 'cached')) return [];
  return [`AI search delivered ${answers} answers (${count('saved')} saved). Readers expanded related excerpts ${count('more-excerpts')} times, revisited ${count('history')} past answers and created ${count('link')} links. Shared answers were opened ${count('received')} times.` +
    (bookmarks ? ` Readers saved ${bookmarks} ${bookmarks === 1 ? 'answer' : 'answers'} to My Study.` : '') +
    (deep ? ` Readers requested ${deep} in-depth ${deep === 1 ? 'answer' : 'answers'}.` : '') +
    (first === null ? '' : ` New answers took ${first.toFixed(1)}s on average to start.`)];
}
