import { getKV } from './kv';
export const systems = ['Claude', 'ChatGPT', 'Gemini', 'Perplexity', 'Google'];
export const grades = ['Unsupported', 'Partial', 'Faithful'];
export const reviewKey = 'aicite:reviews';
export type Review = {
  id: string;
  system: string;
  grade: string;
  cited: boolean;
  at: number;
  answer: string;
  source: string;
};
export async function reviews() {
  try {
    const rows = (await getKV()?.lrange(reviewKey, 0, 299)) ?? [];
    return rows.map((v) => (typeof v === 'string' ? JSON.parse(v) : v)) as Review[];
  } catch {
    return [];
  }
}
