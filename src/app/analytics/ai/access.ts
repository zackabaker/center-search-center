import { aiAgentKind } from '@/lib/ai-agents';

export const MCP_START = '2026-12-17';

export type AccessDay = {
  day: string;
  assistant: number;
  index: number;
  bulk: number;
  calls: number;
  failed: number;
  referrals: number;
};

const rank = (counts: Map<string, number>) => [...counts].sort((a, b) => b[1] - a[1]);

// Newest day first. Each series measures a different event. In particular,
// a referral with input is still a reader and never adds to assistant fetches.
export function summarizeAccess(days: string[], crawler: unknown[], mcp: unknown[], referrals: number[]) {
  if (crawler.length !== days.length || mcp.length !== days.length) return null;
  const clients = new Map<string, number>();
  const tools = new Map<string, number>();
  const starts = new Map<string, number>();
  let checks = 0;
  const daily = days.map((day, i): AccessDay => {
    const row = { day, assistant: 0, index: 0, bulk: 0, calls: 0, failed: 0, referrals: referrals[i] ?? 0 };
    for (const [family, value] of Object.entries(crawler[i] ?? {})) {
      const kind = aiAgentKind(family);
      if (kind === 'live') row.assistant += Number(value) || 0;
      if (kind === 'search') row.index += Number(value) || 0;
      if (kind === 'training') row.bulk += Number(value) || 0;
    }
    for (const [field, value] of Object.entries(mcp[i] ?? {})) {
      const [tool, client] = field.split('|');
      const n = Number(value) || 0;
      if (!client) continue;
      if (client === 'mcp-live-check') {
        if (tool !== 'initialize' && tool !== 'failed') checks += n;
      } else if (tool === 'initialize') {
        starts.set(client, (starts.get(client) ?? 0) + n);
      } else if (tool === 'failed') {
        row.failed += n; // subset of calls, never an additional call
      } else {
        row.calls += n;
        clients.set(client, (clients.get(client) ?? 0) + n);
        tools.set(tool, (tools.get(tool) ?? 0) + n);
      }
    }
    return row;
  });
  return { daily, checks, clients: rank(clients), tools: rank(tools), starts: rank(starts) };
}

export function accessTotal(rows: AccessDay[], key: Exclude<keyof AccessDay, 'day'>, start = 0, n = 7) {
  return rows.slice(start, start + n).reduce((sum, r) => sum + r[key], 0);
}

// Use completed UTC days for week-on-week comparisons across the overview
// and the scheduled digest, leaving today's partial count in the detail view.
export function accessStats(daily: AccessDay[]) {
  const stat = (label: string, key: 'assistant' | 'calls' | 'referrals') => ({
    label, cur: accessTotal(daily, key, 1), prev: accessTotal(daily, key, 8),
    coverage: key === 'calls' && (!daily[14] || daily[14].day < MCP_START) ? 'Tracking since Dec 17' : undefined,
  });
  return [stat('Assistant fetches', 'assistant'), stat('MCP tool calls', 'calls'), stat('AI referrals with input', 'referrals')];
}
