// A snapshot contains one question and its answer, including the inline
// citations. Never include a thread, account data or retrieval diagnostics.
export type AnswerRecord = { question: string; content: string };

export function answerRecord(input: unknown): AnswerRecord | null {
  if (!input || typeof input !== 'object') return null;
  const { question, content } = input as Partial<AnswerRecord>;
  if (typeof question !== 'string' || !question.trim() || question.length > 4000 ||
      typeof content !== 'string' || !content.trim() || content.length > 60000) return null;
  return { question, content };
}

export function answerText({ question, content }: AnswerRecord, origin: string) {
  const text = content.replace(/\[([^\]]+)\]\((\/post\/[^\s)]+)\)/g, '$1 (' + origin + '$2)');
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
