import { getKV } from './kv';
import { accessToken } from './gsc';
import sitemap from '@/app/sitemap';

type Inspect = { verdict?: string; coverageState?: string; googleCanonical?: string; userCanonical?: string };
type Row = { path: string; section: string; status: string; conflict?: string; verdict: string };
type Sample = { day: string; rows: Row[]; error?: string };
const KEY = 'gsc:inspections';
export function sampleUrls(urls: string[], day: number) {
  const groups = new Map<string, string[]>();
  for (const url of urls.sort()) {
    const key = new URL(url).pathname.split('/')[1];
    const section = ['post', 'concepts', 'topics', 'guide', 'generative-anthropology'].includes(key) ? key : 'other';
    if (!groups.has(section)) groups.set(section, []);
    groups.get(section)!.push(url);
  }
  return [...groups].flatMap(([section, urls]) => {
    const n = Math.min(urls.length, section === 'post' ? 8 : 2);
    return Array.from({ length: n }, (_, i) => ({ section, url: urls[(day * n + i) % urls.length] }));
  });
}
export async function inspectSample() {
  const kv = getKV();
  if (!kv) return;
  const today = new Date().toISOString().slice(0, 10);
  const sample: Sample = { day: today, rows: [] };
  try {
    const token = await accessToken();
    const siteUrl = process.env.GSC_SITE_URL || 'sc-domain:center.study';
    const urls = sampleUrls(
      (await sitemap()).map((r) => r.url),
      Math.floor(Date.now() / 86400000),
    );
    async function inspect({ section, url }: (typeof urls)[number]) {
      const res = await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteUrl, inspectionUrl: url, languageCode: 'en-US' }),
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok)
        throw new Error(
          `URL Inspection returned HTTP ${res.status}. Check the service account’s property access and quota.`,
        );
      const result = (await res.json()).inspectionResult?.indexStatusResult as Inspect | undefined;
      if (!result) throw new Error('No index status in response.');
      const conflict = [result.googleCanonical, result.userCanonical].find((c) => c && c !== url);
      sample.rows.push({
        section,
        path: new URL(url).pathname,
        status: result.coverageState ?? 'Unknown',
        verdict: result.verdict ?? 'UNKNOWN',
        conflict,
      });
    }
    // Probe first. On restricted accounts make only one denied request.
    await inspect(urls[0]);
    for (let i = 1; i < urls.length; i += 5) {
      const batch = await Promise.allSettled(urls.slice(i, i + 5).map(inspect));
      const failed = batch.find((r) => r.status === 'rejected');
      if (failed) throw failed.reason;
    }
  } catch (e) {
    sample.error =
      e instanceof Error && e.message.startsWith('URL Inspection returned HTTP')
        ? e.message
        : 'Inspection unavailable. Check access and retry on the next daily run.';
  }
  const pipe = kv.pipeline();
  pipe.lpush(KEY, JSON.stringify(sample));
  pipe.ltrim(KEY, 0, 59);
  await pipe.exec();
  return !sample.error;
}
export async function inspectionHistory() {
  try {
    const rows = (await getKV()?.lrange(KEY, 0, 29)) ?? [];
    const days = new Map<string, Sample>();
    for (const v of rows) {
      const s: Sample = typeof v === 'string' ? JSON.parse(v) : v;
      if (!days.has(s.day)) days.set(s.day, s);
    }
    return [...days.values()];
  } catch {
    return [];
  }
}
