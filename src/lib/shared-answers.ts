import { getKV } from './kv';
import { answerRecord, type AnswerRecord } from './answer-record';

// The development server never writes preview shares into the live store.
const dev = globalThis as typeof globalThis & { previewAnswers?: Map<string, AnswerRecord> };
const preview = process.env.NODE_ENV === 'development'
  ? (dev.previewAnswers ??= new Map<string, AnswerRecord>()) : null;

export async function createShare(record: AnswerRecord) {
  const id = crypto.randomUUID();
  if (preview) {
    if (preview.size >= 100) preview.delete(preview.keys().next().value!);
    preview.set(id, record);
  } else {
    const kv = getKV();
    if (!kv) throw new Error('Share storage unavailable');
    await kv.set('answer-share:' + id, record, { ex: 365 * 86400 });
  }
  return id;
}

export async function readShare(id: string) {
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)) return null;
  if (preview) return preview.get(id) ?? null;
  const kv = getKV();
  if (!kv) throw new Error('Share storage unavailable');
  return answerRecord(await kv.get('answer-share:' + id));
}
