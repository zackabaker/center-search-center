import { studyKey } from '@/lib/study-sync';
import { logAction } from './log-action';

// A snapshot contains one question and its answer, including the inline
// citations. Never include a thread, account data or retrieval diagnostics.
export type AnswerRecord = { question: string; content: string; studyNote?: boolean };

export function answerRecord(input: unknown): AnswerRecord | null {
  if (!input || typeof input !== 'object') return null;
  const { question, content, studyNote } = input as Partial<AnswerRecord>;
  if (typeof question !== 'string' || !question.trim() || question.length > 4000 ||
      typeof content !== 'string' || !content.trim() || content.length > 60000) return null;
  return studyNote === true ? { question, content, studyNote: true } : { question, content };
}

export function answerText({ question, content }: AnswerRecord, origin: string) {
  const text = content.replace(/\[([^\]]+)\]\((\/post\/[^\s)]+|\/intro-center-study-zack-baker(?:#p\d{2})?)\)/g, '$1 (' + origin + '$2)');
  return question + '\n\n' + text + '\n\n— Center Study';
}

export type HistoryItem = AnswerRecord & { ts: number };
const key = 'csc-answer-history-v1';

export function readHistory(): HistoryItem[] {
  try {
    const stored = localStorage.getItem(key);
    if (stored !== null) return JSON.parse(stored).filter((v: HistoryItem) => answerRecord(v) && Number.isFinite(v.ts));
    // Include answers still in the old one-day cache on the first visit.
    const old = JSON.parse(localStorage.getItem('csc-ask-cache') || '[]');
    return old.flatMap(({ question, answer, ts }: { question: string; answer: { content?: string; truncated?: boolean }; ts: number }) => {
      const item = answerRecord({ question, content: answer?.content });
      return item && !answer?.truncated && Date.now() - ts < 86400000 ? [{ ...item, ts }] : [];
    });
  } catch { return []; }
}

export function writeHistory(items: HistoryItem[]) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
    notifyReaders();
    return true;
  } catch { return false; }
}

export function rememberAnswer(record: AnswerRecord) {
  const item = answerRecord(record);
  if (!item) return;
  const previous = readHistory().filter(e => e.question !== record.question || e.content !== record.content);
  const ts = Math.max(Date.now(), (previous[0]?.ts ?? 0) + 1);
  const items = [{ ...item, ts }, ...previous.slice(0, 49)];
  while (!writeHistory(items) && items.length > 1) items.pop();
}

// Bookmarks are independent of recent history. Clearing history or reading a
// 51st answer must never discard a question the reader chose to keep.
export const ANSWERS_CHANGED = 'csc-answers-changed';
const savedKey = 'csc-bookmarked-answers-v1';

function notifyReaders() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(ANSWERS_CHANGED));
}

export function readSavedAnswers(): HistoryItem[] {
  try {
    const stored: HistoryItem[] = JSON.parse(localStorage.getItem(studyKey(savedKey)) || '[]');
    return stored.filter(v => answerRecord(v) && Number.isFinite(v.ts));
  } catch { return []; }
}

export function sameAnswer(a: AnswerRecord, b: AnswerRecord) {
  return a.question === b.question && a.content === b.content;
}

export function toggleSavedAnswer(record: AnswerRecord) {
  const item = answerRecord(record);
  if (!item) return false;
  try {
    const saved = readSavedAnswers();
    const remaining = saved.filter(v => !sameAnswer(v, item));
    const adding = remaining.length === saved.length;
    if (adding) {
      const ts = Math.max(Date.now(), (saved[0]?.ts ?? 0) + 1);
      remaining.unshift({ ...item, ts });
    }
    localStorage.setItem(studyKey(savedKey), JSON.stringify(remaining));
    logAction(adding ? 'bookmark-answer' : 'remove-answer-bookmark');
    notifyReaders();
    return true;
  } catch { return false; }
}
