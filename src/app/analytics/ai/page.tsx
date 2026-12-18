import Grade from './Grade';
import {reviews,systems,grades} from '@/lib/citation-reviews';
import Link from 'next/link';
import { loadConsole } from '../load';
import TrendChart from '../TrendChart';
import { RoomHead, Unavailable, dayLabel, duration, sub, thead, timeET } from '../ui';
import { QUESTIONS, readCitations } from '@/lib/ai-citations';
import { getKV } from '@/lib/kv';

// /analytics/ai — how the AI systems see the site, in the three places it
// can be measured: whether assistants cite it when asked (the mission's own
// yardstick), the readers they send, and the pages their crawlers and
// agents fetch.

export const dynamic = 'force-dynamic';

const TOOL_NAME: Record<string, string> = {
  search_archive: 'searched', find_phrase: 'looked for the phrase', read_text: 'read', verify_quote: 'checked the quote', list_texts: 'listed texts',
};
type McpCall = { t: number; tool: string; q: string; client: string; err?: boolean };

// Calls to the MCP server (src/app/mcp/route.ts): 30 days of counts, the
// distinct-sender estimates and the latest calls with what was asked.
async function loadMcp(): Promise<{ d1: number; d7: number; d30: number; who7: number; who30: number; clients: [string, number][]; tools: [string, number][]; recent: McpCall[] }> {
  const out = { d1: 0, d7: 0, d30: 0, who7: 0, who30: 0, clients: [] as [string, number][], tools: [] as [string, number][], recent: [] as McpCall[] };
  const kv = getKV();
  if (!kv) return out;
  try {
    const days = Array.from({ length: 30 }, (_, i) => new Date(Date.now() - i * 86400000).toISOString().slice(0, 10));
    const pipe = kv.pipeline();
    for (const d of days) pipe.hgetall(`mcp:day:${d}`);
    pipe.pfcount(...(days.slice(0, 7).map((d) => `mcp:who:${d}`) as [string, ...string[]]));
    pipe.pfcount(...(days.map((d) => `mcp:who:${d}`) as [string, ...string[]]));
    pipe.lrange('mcp:log', 0, 59);
    const r = await pipe.exec();
    const clients = new Map<string, number>();
    const tools = new Map<string, number>();
    days.forEach((_, i) => {
      for (const [field, raw] of Object.entries((r[i] as Record<string, unknown> | null) ?? {})) {
        const [tool, client] = field.split('|');
        const n = Number(raw) || 0;
        out.d30 += n; if (i < 7) out.d7 += n; if (i === 0) out.d1 += n;
        clients.set(client, (clients.get(client) ?? 0) + n);
        tools.set(tool, (tools.get(tool) ?? 0) + n);
      }
    });
    out.who7 = Number(r[30]) || 0;
    out.who30 = Number(r[31]) || 0;
    out.clients = [...clients].sort((a, b) => b[1] - a[1]);
    out.tools = [...tools].sort((a, b) => b[1] - a[1]);
    out.recent = ((r[32] as unknown[]) ?? []).flatMap((x) => {
      try { return [(typeof x === 'string' ? JSON.parse(x) : x) as McpCall]; } catch { return []; }
    });
  } catch {
    /* optional */
  }
  return out;
}

const ENDPOINT_NAME: Record<string, string> = {
  download: 'whole-archive download', index: 'corpus index', text: 'single texts', semantic: 'semantic search',
  grep: 'phrase search', verify: 'quote check', guide: 'llms.txt and specs', pages: 'pages',
};
const ENDPOINTS: [string, string][] = [
  ['download', 'whole-archive downloads'], ['text', 'single texts'], ['semantic', 'semantic searches'], ['grep', 'phrase searches'], ['verify', 'quote checks'],
];

export default async function AiPage() {
  const data = await loadConsole();
  if (!data) return <Unavailable />;
  const [report,manual,mcp] = await Promise.all([readCitations(),reviews(),loadMcp()]);
  const good = report.checks.filter((c) => !c.error);
  const cited = good.filter((c) => c.cited).length;
  const viaAi = data.allSessions
    .filter((s) => s.ai && !s.mine)
    .sort((a, b) => b.start - a.start)
    .slice(0, 12);

  return (
    <>
      <RoomHead title="AI">
        Three views of the same question — is center.study the source the AI systems reach for? What assistants cite when asked, the readers they send, and what their crawlers fetch.
      </RoomHead>

      <h2 className={sub}>Answer fidelity</h2>
      <p className="text-sm my-2">Review Claude’s saved answers or paste a response from another system. Counts use the latest manual review per question and system in the last 300 records.</p>
      {systems.map(system=>{
        const latest=[...new Map(manual.filter(m=>m.system===system).reverse().map(m=>[m.id,m])).values()];
        return <details className="text-sm py-1" key={system}><summary className="cursor-pointer">{system} · {latest.length ? `${latest.filter(m=>m.grade==='Faithful').length}/${latest.length} faithful · ${latest.filter(m=>m.cited).length} cite the archive`:'unreviewed'}</summary>
          {latest.map(r=><div key={r.id} className="my-3"><strong>{QUESTIONS.find(q=>q.id===r.id)?.q}</strong>{' '}· {r.grade} · {dayLabel(new Date(r.at).toISOString().slice(0,10))}<p>{r.answer}</p><a className="underline" href={r.source}>Check source</a></div>)}
        </details>;
      })}
      <Grade systems={systems} grades={grades} questions={QUESTIONS.map(q=>{
        const c=report.checks.find(c=>c.id===q.id);
        return {...q,answer:c?.answer,cited:c?.cited};
      })}/>
      <h2 className={sub}>Does Claude cite the archive?</h2>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        {QUESTIONS.length}{' questions people ask about Generative Anthropology are put to Claude with web search on, two a day, so each is re-asked about every 25 days. For every answer: was center.study among the sources it cited, and who was cited instead?'}
      </p>
      {good.length === 0 ? (
        <p className="mt-3 text-sm text-gray-400">
          {report.checks.length > 0
            ? 'The first checks ran into errors — they are retried on the next daily run.'
            : 'No checks have run yet — the first two go out with the next daily run.'}
        </p>
      ) : (
        <>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-3">
            <span className="text-2xl font-semibold tabular-nums text-gray-900 dark:text-gray-100">
              {cited}{' of '}{good.length}
            </span>
            <span className="text-sm text-gray-600 dark:text-gray-300">answers cite center.study</span>
            {report.pending > 0 && (
              <span className="text-xs text-gray-400">{report.pending}{' question'}{report.pending === 1 ? '' : 's'}{' not checked yet'}</span>
            )}
          </p>
          {report.weekly.length >= 2 && (
            <div className="mt-4 max-w-md">
              <TrendChart
                title="Answers citing center.study / week (%)"
                points={report.weekly.map((w) => ({
                  label: `wk of ${dayLabel(w.week)}`,
                  value: w.total > 0 ? Math.round((w.cited / w.total) * 100) : 0,
                }))}
                colorClass="text-[#6250d6] dark:text-[#9085e9]"
                headline={`${Math.round((cited / good.length) * 100)}%`}
                deltaPct={null}
                deltaVs=""
              />
            </div>
          )}
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className={thead}>
                  <th className="py-1.5 pr-3 font-normal">Question</th>
                  <th className="py-1.5 pr-3 font-normal">Cited you</th>
                  <th className="py-1.5 pr-3 font-normal">Cited instead</th>
                  <th className="py-1.5 pr-0 font-normal text-right">Checked</th>
                </tr>
              </thead>
              <tbody>
                {report.checks.map((c) => (
                  <tr key={c.id} className="border-b border-gray-100 dark:border-gray-900 align-top">
                    <td className="py-1.5 pr-3 text-gray-900 dark:text-gray-100">{c.q}</td>
                    <td className="py-1.5 pr-3 whitespace-nowrap">
                      {c.error ? (
                        <span className="text-xs text-gray-400">{c.error}</span>
                      ) : c.cited ? (
                        <span className="rounded bg-emerald-100 dark:bg-emerald-900/40 px-1.5 py-0.5 text-xs font-medium text-emerald-800 dark:text-emerald-200">
                          {'yes'}{c.ourUrls[0] ? ` · ${c.ourUrls[0]}` : ''}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {'no'}
                          {c.seenRank ? ` — seen at result ${c.seenRank}, not used` : c.searched ? ' — not in its results' : ' — it didn’t search'}
                        </span>
                      )}
                    </td>
                    <td className="py-1.5 pr-3 text-xs text-gray-600 dark:text-gray-300">
                      <span className="line-clamp-2 break-words">
                        {c.top.filter((t) => !t.host.endsWith('center.study')).slice(0, 4).map((t) => t.host).join(' · ') || '·'}
                      </span>
                    </td>
                    <td className="py-1.5 pr-0 text-right text-xs tabular-nums text-gray-400 whitespace-nowrap">{timeET.format(c.at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {report.rivals.length > 0 && (
            <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
              <span className="text-xs uppercase tracking-wide text-gray-400">Cited most across these answers</span>{' '}
              {report.rivals.map((r) => `${r.host} (${r.n})`).join(' · ')}
            </p>
          )}
        </>
      )}
      <p className="mt-2 text-xs text-gray-400 dark:text-gray-600">
        One assistant, one phrasing per question, re-asked weekly — a consistent yardstick rather than a census. Each check is a paid model call with a web search.
      </p>

      <h2 className={sub}>Readers sent by assistants</h2>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        {data.aiRef.total7}{' this week, '}{data.aiRef.total30}{' in 30 days'}
        {data.aiRef.byProduct.length > 0 && <>{' ('}{data.aiRef.byProduct.map((b) => `${b.name} ${b.n}`).join(', ')}{')'}</>}
        {'. A floor: the assistants’ mobile apps strip the referrer, and Search Console can’t see this traffic at all.'}
      </p>
      {viaAi.length > 0 && (
        <ol className="mt-2 space-y-1 text-sm">
          {viaAi.map((s) => (
            <li key={s.id} className="flex flex-wrap items-baseline gap-x-2">
              <Link href={`/analytics/session/${s.id}`} className="w-28 shrink-0 text-xs tabular-nums text-gray-500 underline">{timeET.format(s.start)}</Link>
              <span className="rounded bg-indigo-100 dark:bg-indigo-900/40 px-1.5 py-0.5 text-xs text-indigo-800 dark:text-indigo-200">{s.ai}</span>
              <span className="min-w-0 break-words text-gray-800 dark:text-gray-200">{s.events.find((e) => e.type === 'page')?.label ?? ''}</span>
              <span className="text-xs text-gray-400">{duration(s.mins)}{' · '}{s.pages}{' page'}{s.pages === 1 ? '' : 's'}</span>
            </li>
          ))}
        </ol>
      )}

      <h2 id="ai-systems" className={sub}>AI systems reading the archive</h2>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        Page fetches by AI crawlers and agents, counted where the request arrives (they never run the page’s JavaScript). “Live” = an assistant fetching the page to answer someone right then.
      </p>
      {data.crawlers.length === 0 ? (
        <p className="mt-3 text-sm text-gray-400">Counting began Nov 17 — fetches appear here as they happen.</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm tabular-nums">
            <thead>
              <tr className={thead}>
                <th className="py-1.5 pr-3 font-normal">Agent</th>
                <th className="py-1.5 pr-3 font-normal text-right">Today</th>
                <th className="py-1.5 pr-3 font-normal text-right">7 days</th>
                <th className="py-1.5 pr-3 font-normal text-right">30 days</th>
                <th className="py-1.5 pr-0 font-normal">Fetched most</th>
              </tr>
            </thead>
            <tbody>
              {data.crawlers.map((c) => (
                <tr key={c.family} className="border-b border-gray-100 dark:border-gray-900 align-top">
                  <td className="py-1.5 pr-3 whitespace-nowrap text-gray-900 dark:text-gray-100">
                    {c.family}
                    {c.kind && (
                      <span className={`ml-1.5 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                        c.kind === 'live'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200'
                          : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
                      }`}>{c.kind}</span>
                    )}
                  </td>
                  <td className="py-1.5 pr-3 text-right text-gray-700 dark:text-gray-300">{c.d1 || '·'}</td>
                  <td className="py-1.5 pr-3 text-right text-gray-700 dark:text-gray-300">{c.d7 || '·'}</td>
                  <td className="py-1.5 pr-3 text-right text-gray-900 dark:text-gray-100">{c.d30}</td>
                  <td className="py-1.5 pr-0 text-xs text-gray-600 dark:text-gray-300">
                    <span className="line-clamp-2 break-words">
                      {c.topPaths.slice(0, 3).map((p) => `${p.label} (${p.n})`).join(' · ') || '·'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 id="mcp" className={sub}>Asked through the MCP server</h2>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        People who added center.study/mcp to Claude, ChatGPT, Cursor or another client. Each line is one thing their model asked the archive for. Anonymous; your own calls are left out when the request carries your key.
      </p>
      {mcp.d30 === 0 ? (
        <p className="mt-3 text-sm text-gray-400">Opened Dec 17. Calls appear here as they happen.</p>
      ) : (
        <>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm text-gray-600 dark:text-gray-300">
            <span><span className="text-xl font-semibold tabular-nums text-gray-900 dark:text-gray-100">{mcp.d1}</span>{' calls today'}</span>
            <span><span className="text-xl font-semibold tabular-nums text-gray-900 dark:text-gray-100">{mcp.d7}</span>{' in 7 days'}</span>
            <span><span className="text-xl font-semibold tabular-nums text-gray-900 dark:text-gray-100">{mcp.d30}</span>{' in 30 days'}</span>
            <span><span className="text-xl font-semibold tabular-nums text-gray-900 dark:text-gray-100">{mcp.who30}</span>{' senders in 30 days ('}{mcp.who7}{' this week)'}</span>
          </p>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
            <span className="text-xs uppercase tracking-wide text-gray-400">Clients</span>{' '}{mcp.clients.map(([c, n]) => `${c} (${n})`).join(' · ')}
            <span className="ml-4 text-xs uppercase tracking-wide text-gray-400">Tools</span>{' '}{mcp.tools.map(([t, n]) => `${t} (${n})`).join(' · ')}
          </p>
          <ol className="mt-3 text-sm">
            {mcp.recent.map((c, i) => (
              <li key={i} className="flex flex-wrap items-baseline gap-x-2 border-b border-gray-100 py-1.5 dark:border-gray-900">
                <span className="w-28 shrink-0 text-xs tabular-nums text-gray-500">{timeET.format(c.t)}</span>
                <span className="text-xs text-gray-500 dark:text-gray-400">{TOOL_NAME[c.tool] ?? c.tool}</span>
                <span className="min-w-0 break-words text-gray-900 dark:text-gray-100">{c.q}</span>
                <span className="text-xs text-gray-400">{c.client}{c.err ? ' · failed' : ''}</span>
              </li>
            ))}
          </ol>
        </>
      )}

      <h2 id="pipelines" className={sub}>Scripts and pipelines</h2>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        Programs people point at the archive: the bulk download, per-text JSON and Markdown, the search and quote-check endpoints, and scripts fetching pages. This is where someone loading the corpus into a model shows up. Requests are counted, not people; “sources” estimates distinct senders.
      </p>
      {data.machine.rows.length === 0 ? (
        <p className="mt-3 text-sm text-gray-400">Counting began Dec 16. Requests appear here as they happen.</p>
      ) : (
        <>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm text-gray-600 dark:text-gray-300">
            {ENDPOINTS.map(([key, label]) => (
              <span key={key}>
                <span className="text-xl font-semibold tabular-nums text-gray-900 dark:text-gray-100">{data.machine.endpoints[key]?.d30 ?? 0}</span>{' '}{label}
              </span>
            ))}
            <span>
              <span className="text-xl font-semibold tabular-nums text-gray-900 dark:text-gray-100">{data.machine.sources30}</span>{' sources in 30 days ('}{data.machine.sources7}{' this week)'}
            </span>
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm tabular-nums">
              <thead>
                <tr className={thead}>
                  <th className="py-1.5 pr-3 font-normal">Client</th>
                  <th className="py-1.5 pr-3 font-normal text-right">Today</th>
                  <th className="py-1.5 pr-3 font-normal text-right">7 days</th>
                  <th className="py-1.5 pr-3 font-normal text-right">30 days</th>
                  <th className="py-1.5 pr-0 font-normal">Asked for</th>
                </tr>
              </thead>
              <tbody>
                {data.machine.rows.map((r) => (
                  <tr key={r.client} className="border-b border-gray-100 dark:border-gray-900 align-top">
                    <td className="py-1.5 pr-3 whitespace-nowrap text-gray-900 dark:text-gray-100">{r.client}</td>
                    <td className="py-1.5 pr-3 text-right text-gray-700 dark:text-gray-300">{r.d1 || '·'}</td>
                    <td className="py-1.5 pr-3 text-right text-gray-700 dark:text-gray-300">{r.d7 || '·'}</td>
                    <td className="py-1.5 pr-3 text-right text-gray-900 dark:text-gray-100">{r.d30}</td>
                    <td className="py-1.5 pr-0 text-xs text-gray-600 dark:text-gray-300">
                      {Object.entries(r.by).sort((a, b) => b[1] - a[1]).map(([e, n]) => `${ENDPOINT_NAME[e] ?? e} (${n})`).join(' · ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.machine.texts.length > 0 && (
            <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">
              <span className="text-xs uppercase tracking-wide text-gray-400">Texts fetched most by programs</span>{' '}
              {data.machine.texts.map((t) => `${t.label} (${t.n})`).join(' · ')}
            </p>
          )}
        </>
      )}
      <p className="mt-2 text-xs text-gray-400 dark:text-gray-600">
        What can’t be seen: once someone has the download, every question they ask their model happens on their machine. A program that calls itself a browser is listed as “Browser”.
      </p>
    </>
  );
}
