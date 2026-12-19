// Shared vocabulary for "AI systems" on both sides of the site:
//
//  - user-agents of AI crawlers and agents. They fetch pages without running
//    JavaScript, so the client trackers never see them; src/proxy.ts counts
//    them where the page request arrives. The proxy's matcher repeats these
//    tokens as a static literal (matcher entries can't reference a constant)
//    — keep the two lists in step.
//  - referrer hostnames of AI chat products, classified at read time on
//    /analytics from the hostnames the activity log already stores.

export type AiAgentKind = 'live' | 'search' | 'training';

// Order matters: the specific tokens precede the generic ones they contain.
const FAMILIES: [RegExp, string, AiAgentKind][] = [
  // "live": a person asked the assistant something and it fetched the page
  // right then — a citation in progress.
  [/ChatGPT-User/, 'ChatGPT-User', 'live'],
  [/Claude-User/, 'Claude-User', 'live'],
  [/Perplexity-User/, 'Perplexity-User', 'live'],
  [/MistralAI-User/, 'MistralAI-User', 'live'],
  // "search": indexers behind the assistants' search features.
  [/OAI-SearchBot/, 'OAI-SearchBot', 'search'],
  [/Claude-SearchBot/, 'Claude-SearchBot', 'search'],
  [/PerplexityBot/, 'PerplexityBot', 'search'],
  [/DuckAssistBot/, 'DuckAssistBot', 'search'],
  [/YouBot/, 'YouBot', 'search'],
  // "training": bulk collection for model training.
  [/GPTBot/, 'GPTBot', 'training'],
  [/ClaudeBot|anthropic-ai|Claude-Web/, 'ClaudeBot', 'training'],
  [/meta-externalagent/, 'Meta-AI', 'training'],
  [/Amazonbot/, 'Amazonbot', 'training'],
  [/Bytespider/, 'Bytespider', 'training'],
  [/CCBot/, 'CCBot', 'training'],
  [/cohere-ai/, 'cohere-ai', 'training'],
  [/Diffbot/, 'Diffbot', 'training'],
];

export function aiCrawlerFamily(ua: string | null | undefined): string | null {
  if (!ua) return null;
  for (const [re, name] of FAMILIES) if (re.test(ua)) return name;
  return null;
}

export function aiAgentKind(family: string): AiAgentKind | null {
  return FAMILIES.find(([, name]) => name === family)?.[2] ?? null;
}

const REFERRERS: [RegExp, string][] = [
  [/(^|\.)chatgpt\.com$|(^|\.)chat\.openai\.com$/, 'ChatGPT'],
  [/(^|\.)perplexity\.ai$/, 'Perplexity'],
  [/(^|\.)claude\.ai$/, 'Claude'],
  [/^gemini\.google\.com$/, 'Gemini'],
  [/^copilot\.microsoft\.com$/, 'Copilot'],
  [/(^|\.)deepseek\.com$/, 'DeepSeek'],
  [/(^|\.)grok\.com$|^x\.ai$/, 'Grok'],
  [/(^|\.)meta\.ai$/, 'Meta AI'],
  [/(^|\.)you\.com$/, 'You.com'],
  [/(^|\.)phind\.com$/, 'Phind'],
];

/** True for a product name aiReferrer() can return ("ChatGPT", "Claude"…). */
export const isAiProduct = (name: string): boolean => REFERRERS.some(([, n]) => n === name);

/** The AI product a referrer hostname belongs to, or null. */
export function aiReferrer(host: string | null | undefined): string | null {
  if (!host) return null;
  const h = host.toLowerCase();
  for (const [re, name] of REFERRERS) if (re.test(h)) return name;
  return null;
}

// Scripts and pipelines: programs people point at the site (a Python loader
// feeding the corpus to a model, an agent framework, curl). They name
// themselves by HTTP library, not by product. src/proxy.ts counts them on the
// machine endpoints and, for the tokens repeated in its matcher, on pages.
const TOOLS: [RegExp, string][] = [
  [/langchain/i, 'LangChain'],
  [/llama[-_ ]?index/i, 'LlamaIndex'],
  [/firecrawl/i, 'Firecrawl'],
  [/jina/i, 'Jina Reader'],
  [/crawl4ai/i, 'Crawl4AI'],
  [/tavily/i, 'Tavily'],
  [/python-requests|python-httpx|Python-urllib|aiohttp|httpx|Scrapy/, 'Python script'],
  [/curl\/|Wget\//, 'curl / wget'],
  [/node-fetch|undici|axios\/|^node$|Bun\/|Deno\//, 'JavaScript script'],
  [/Go-http-client/, 'Go script'],
  [/okhttp|Java\//, 'Java script'],
];

/** Who is asking, for the machine-access counts: an AI agent family, a named
 *  toolkit or HTTP library, "Browser", or "Unnamed program". */
export function machineClient(ua: string | null | undefined): string {
  const family = aiCrawlerFamily(ua);
  if (family) return family;
  if (!ua) return 'Unnamed program';
  for (const [re, name] of TOOLS) if (re.test(ua)) return name;
  if (/Mozilla\//.test(ua)) return 'Browser';
  return 'Unnamed program';
}

// A self-declared name, never an inference from missing input.
export function automationFamily(ua: string | null): string | undefined {
  if (!ua) return;
  const named = machineClient(ua);
  if (named !== 'Browser' && named !== 'Unnamed program') return named;
  if (/Googlebot|GoogleOther|Google-InspectionTool/i.test(ua)) return 'Google crawler';
  if (/bingbot|bingpreview/i.test(ua)) return 'Bing crawler';
  if (/Applebot/i.test(ua)) return 'Applebot';
  if (/Slackbot|Twitterbot|facebookexternalhit|LinkedInBot|Discordbot|preview/i.test(ua)) return 'Link preview';
  if (/headless|lighthouse/i.test(ua)) return 'Browser automation';
  if (/(?<!cu)bot|crawl|spider|slurp|fetch|scrape|monitor/i.test(ua)) return 'Other automation';
}

// The MCP server is stateless. Never correlate by network or store arbitrary
// client names from user agents or clientInfo.
export function mcpClient(value: unknown): string {
  const ua = typeof value === 'string' ? value.slice(0, 512) : '';
  if (/^mcp-live-check(?:$|[ /])/i.test(ua)) return 'mcp-live-check';
  if (/\bclaude(?:[-_ ]?(?:ai|desktop|code))?\b/i.test(ua)) return 'Claude';
  if (/\b(?:chatgpt|openai|codex)\b/i.test(ua)) return 'OpenAI';
  if (/\bcursor\b/i.test(ua)) return 'Cursor';
  if (/\b(?:vscode|visual studio code)\b/i.test(ua)) return 'VS Code';
  if (/\bgemini\b/i.test(ua)) return 'Gemini';
  return machineClient(ua);
}

// Only public routes go into the recent feed. No private links or queries.
export function assistantTarget(path: string): string | undefined {
  if (/^\/(?:concepts|post|topics|oracle\/a|api\/corpus)\/[a-z0-9-]{1,150}$/.test(path)) return path;
  if (/^\/(?:ask|concepts|search|topics|begin|guide|browse|intro-center-study-zack-baker|about|developers|llms\.txt|api\/(?:download|corpus|grep|semantic|verify))?$/.test(path)) return path;
}
