import { accessStats, accessTotal, type AccessDay } from './access';
import { loadFreshSearches } from '../fresh';
import { classifySearches } from '../search-visits';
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

type AssistantFetch = { t: number; family: string; target: string; concept?: string };

async function recentAccess() {
  const kv = getKV();
  if (!kv) return null;
  try {
    const pipe = kv.pipeline();
    pipe.lrange('mcp:log', 0, 99);
    pipe.lrange('assistant:recent', 0, 49);
    const senders = Array.from({ length: 30 }, (_, i) => 'mcp:who:' + new Date(Date.now() - i * 86400000).toISOString().slice(0, 10));
    pipe.pfcount(senders[0], ...senders.slice(1, 7));
    pipe.pfcount(senders[0], ...senders.slice(1));
    const [calls, requests, week, month] = await pipe.exec();
    const rows = <T extends { t: number },>(raw: unknown, days: number): T[] =>
      ((raw as unknown[]) ?? []).flatMap((x) => {
        try {
          const v = (typeof x === 'string' ? JSON.parse(x) : x) as T;
          return v && v.t >= Date.now() - days * 86400000 ? [v] : [];
        } catch { return []; }
      });
    return {
      senders7: Number(week) || 0, senders30: Number(month) || 0,
      calls: rows<McpCall>(calls, 30).filter(c => c.client !== 'mcp-live-check').slice(0, 40),
      requests: rows<AssistantFetch>(requests, 7).slice(0, 20),
    };
  } catch { return null; }
}

function AccessCharts({ daily }: { daily: AccessDay[] }) {
  const keys = ['assistant', 'calls', 'referrals'] as const;
  return (
    <div className="my-6 grid gap-x-8 gap-y-6 sm:grid-cols-3">
      {accessStats(daily).map(({ label, cur, prev }, i) => (
        <TrendChart key={label} title={label} headline={cur.toLocaleString('en-US')}
          points={daily.slice(1).filter(d => keys[i] !== 'calls' || d.day >= '2026-12-17').reverse().map(d => ({ label: dayLabel(d.day), value: d[keys[i]] }))}
          colorClass="text-[#6250d6] dark:text-[#9085e9]"
          deltaPct={prev ? Math.round(100 * (cur - prev) / prev) : null} deltaVs="the previous week"
          deltaFallback={keys[i] === 'calls' && daily[14].day < '2026-12-17' ? 'Tracking since Dec 17' : '0 the previous week'} />
      ))}
    </div>
  );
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
  const [report, manual, recent, fresh] = await Promise.all([readCitations(), reviews(), recentAccess(), loadFreshSearches(1000)]);
  const mcp = data.access;
  const since = Date.parse(data.days[0].day) - 6 * 86400000;
  const outside = classifySearches(fresh, data.allSessions).filter(x => !x.mine && !x.reader && x.row.t >= since);
  const concepts = outside.filter(x => x.term);
  const repeated = concepts.length - new Set(concepts.map(x => x.term)).size;
  const good = report.checks.filter((c) => !c.error);
  const cited = good.filter((c) => c.cited).length;
  const viaAi = data.allSessions
    .filter((s) => s.ai && s.human && !s.crawler && !s.mine)
    .sort((a, b) => b.start - a.start)
    .slice(0, 12);

  return (
    <>
      <RoomHead title="AI and automated access">
        Charts compare the last seven complete UTC days with the previous week. Tables include today. Request times are Eastern.
        MCP counting began December 17, 2026. Client names are self-reported. One question can trigger several requests.
      </RoomHead>
      {mcp ? <AccessCharts daily={mcp.daily} /> : <p>AI counts unavailable.</p>}
      <nav className="flex flex-wrap gap-x-4 gap-y-2 text-sm underline underline-offset-4">
        <a href="#assistant">Assistant requests</a><a href="#mcp">MCP</a>
        <a href="#unconfirmed">Unconfirmed searches</a><a href="#referrals">Referrals</a>
        <a href="#ai-systems">Crawlers</a><a href="#pipelines">API and downloads</a><a href="#fidelity">Citation checks</a>
      </nav>
      <h2 id="assistant" className={sub}>Recent assistant requests</h2>
      <p className="mt-1 text-sm text-gray-500">Selected public pages and endpoints requested by assistant clients. A fetch cannot establish what someone asked, whether the page was cited or whether anyone read it.</p>
      {recent?.requests.length ? <ol className="mt-2 text-sm">
        {recent.requests.map((f, i) => (
          <li key={i} className="flex flex-wrap items-baseline gap-x-3 border-b border-gray-100 py-1.5 dark:border-gray-900">
            <span className="text-xs tabular-nums text-gray-500">{timeET.format(f.t)}</span>
            <span>{f.family}</span><span className="min-w-0 break-all text-gray-500">{f.target}{f.concept && ' · ' + f.concept}</span>
          </li>
        ))}
      </ol> : <p className="mt-2 text-sm">{recent ? 'No recent entries. Earlier fetches were counted only in aggregate.' : 'Recent requests unavailable.'}</p>}

      <h2 id="mcp" className={sub}>MCP tool calls</h2>
      <p className="mt-1 text-sm text-gray-500">
        Counts include failed attempts. Clients report their names independently on initialization and on tool calls. A connection can make many calls or none.
      </p>
      {mcp && mcp.starts.length > 0 && <p className="mt-2 text-sm">Initializations in 30 days · {mcp.starts.map(([name, n]) => name + ' (' + n + ')').join(' · ')}</p>}
      {mcp && mcp.checks > 0 && <p className="mt-1 text-xs text-gray-500">{mcp.checks}{' mcp-live-check calls excluded in 30 days.'}</p>}
      {!mcp ? <p className="text-sm">Tool counts unavailable.</p> : accessTotal(mcp.daily, 'calls', 0, 30) === 0 ? (
        <p className="mt-3 text-sm text-gray-500">No external tool calls recorded in the last 30 days.</p>
      ) : (
        <>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm text-gray-600 dark:text-gray-300">
            <span><span className="text-xl font-semibold tabular-nums text-gray-900 dark:text-gray-100">{mcp.daily[0].calls}</span>{' calls today'}</span>
            <span><span className="text-xl font-semibold tabular-nums text-gray-900 dark:text-gray-100">{accessTotal(mcp.daily, 'calls')}</span>{' in 7 days'}</span>
            <span><span className="text-xl font-semibold tabular-nums text-gray-900 dark:text-gray-100">{accessTotal(mcp.daily, 'calls', 0, 30)}</span>{' in 30 days'}</span>
            <span><span className="text-xl font-semibold tabular-nums text-gray-900 dark:text-gray-100">{accessTotal(mcp.daily, 'failed', 0, 30)}</span>{' failures in 30 days'}</span>
          </p>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
            <span className="text-xs uppercase tracking-wide text-gray-400">Clients</span>{' '}{mcp.clients.map(([c, n]) => `${c} (${n})`).join(' · ')}
            <span className="ml-4 text-xs uppercase tracking-wide text-gray-400">Tools</span>{' '}{mcp.tools.map(([t, n]) => `${t} (${n})`).join(' · ')}
          </p>
          {recent && <p className="mt-1 text-xs text-gray-500">
            Estimated sending addresses · {recent.senders7}{' in 7 days · '}{recent.senders30}{' in 30 days. Shared networks and earlier health checks can affect these estimates.'}
          </p>}
          <ol className="mt-3 text-sm">
            {recent?.calls.map((c, i) => (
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

      <h2 id="unconfirmed" className={sub}>Search activity outside the reader list</h2>
      <p className="mt-1 text-sm text-gray-500">
        {outside.filter(x => x.row.agent).length}{' with a recognized automated client · '}
        {outside.filter(x => !x.row.agent).length}{' without an identified client, including possible crawlers and quiet visits. Based on the latest '}
        {fresh.length}{' search records, limited to seven days. Website searches may overlap with fetches.'}
      </p>
      <p className="mt-2 text-sm">{concepts.length}{' used the site’s concept explanation wording. '}{repeated ? repeated + ' repeated an earlier term in this sample. ' : ''}
        <Link href="/analytics/searches" prefetch={false} className="underline">Full search log →</Link>
      </p>
      {outside.length > 0 && <details className="mt-2 text-sm">
        <summary className="cursor-pointer">Recent searches and how they started</summary>
        <ol>{outside.slice(0, 50).map(({ row, term, automated }, i) => (
          <li key={i} className="flex flex-wrap items-baseline gap-x-2 border-b border-gray-100 py-1.5 dark:border-gray-900">
            <span className="text-xs text-gray-500">{timeET.format(row.t)}</span>
            <span className="min-w-0 break-words">{term || row.q}</span>
            <span className="text-xs text-gray-500">{term ? 'Concept' : row.mode}
              {row.via === 'url' ? ' · from URL' : row.via === 'submit' ? ' · in page' : ''}
              {' · '}{row.agent ?? (automated ? 'likely automated · source unknown' : 'unconfirmed')}
            </span>
          </li>
        ))}</ol>
      </details>}

      <h2 id="referrals" className={sub}>Readers sent by assistants</h2>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        {data.aiRef.total7}{' this week, '}{data.aiRef.total30}{' in 30 days'}
        {data.aiRef.byProduct.length > 0 && <>{' ('}{data.aiRef.byProduct.map((b) => `${b.name} ${b.n}`).join(', ')}{')'}</>}
        {'. Only visits with a recorded interaction and a recognized referring site count here. Some apps omit the referrer.'}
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

      <h2 id="ai-systems" className={sub}>Requests by client family</h2>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        “Live” identifies an assistant client, “search” an indexer, and “bulk” a bulk crawler. Requests to data endpoints may also appear below.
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
                <th className="py-1.5 pr-0 font-normal">Fetched most · all time</th>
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
                      }`}>{c.kind === 'training' ? 'bulk' : c.kind}</span>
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

      <h2 id="pipelines" className={sub}>Scripts and pipelines</h2>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        Requests for downloads, individual texts, search endpoints and other pages. A request alone does not establish AI use. Sources estimate distinct network addresses.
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

      <h2 id="fidelity" className={sub}>Answer fidelity</h2>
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

    </>
  );
}
