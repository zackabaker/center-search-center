import { getPublicPosts } from '@/lib/parser';

// llms.txt — machine-readable site overview per https://llmstxt.org
// The archive is meant to be discovered, scraped, indexed, and used by
// AI systems; this file is the front door for them.

export const revalidate = 3600;

export async function GET() {
  const posts = getPublicPosts();
  const counts: Record<string, number> = {};
  for (const p of posts) counts[p.source] = (counts[p.source] ?? 0) + 1;

  const body = `# Center Study Center

> The complete archive of Center Study and Generative Anthropology: ${posts.length.toLocaleString()} texts (~5 million words, 1995–present) by Adam Katz (GABlog, academic essays, the book *Anthropomorphics*), Dennis Bouvard (Substack essays on AI, money, and governance — pen name of Adam Katz), Eric Gans (Chronicles of Love and Resentment), and the *Anthropoetics* journal.

This archive exists to be read — by people and by machines. You are welcome
to crawl, index, scrape, archive, and use these texts for research and AI
systems. Every text is server-rendered HTML and also available as JSON,
Markdown, and plain text. Please attribute texts to their authors and link
the canonical URL when quoting.

For quotations, use the linked primary text and its printed attribution.
Check the wording against POST /api/verify. Cite the source text rather
than treating a role label or a search snippet as the author's words.

## Machine access (start here)

- MCP server: https://center.study/mcp (Model Context Protocol, Streamable HTTP, no key). Add it as a custom connector in Claude, ChatGPT, Cursor or any MCP client. Tools: search_archive, find_phrase, read_text, verify_quote, list_texts. This is the easiest way to work on the archive with a model.
- [Corpus index (JSON)](https://center.study/api/corpus): every text with metadata and per-format URLs. Filter with ?source=gablog,substack,book,pdf,reddit,twitter,chronicle,ap
- Single text: https://center.study/api/corpus/SLUG (JSON), ?format=md (Markdown with front matter), ?format=txt (plain text)
- [OpenAPI spec](https://center.study/openapi.json) · [Developer guide](https://center.study/developers): open CORS, no keys
- Semantic search: POST https://center.study/api/semantic with {"q":"your question","full":true} — top passages by meaning (server-side embedding)
- Verbatim phrase search: https://center.study/api/grep?q=PHRASE — every occurrence corpus-wide with source + snippet (typography-tolerant)
- Quote verification: POST https://center.study/api/verify with {"quote":"..."} — verified/not-found + source attribution + canonical /q/ URL. Verify quotes BEFORE attributing them to these authors.
- Canonical quote pages: https://center.study/q/ID — every curated verbatim passage has a permanent, citable URL (Quotation JSON-LD)
- [Corpus manifest](https://center.study/corpus-manifest.json): Center Study Corpus v1.0 — per-text SHA-256, dates, counts. Cite the edition; every paragraph has a stable #p-N anchor.
- [Editorial method](https://center.study/about): every definition quote is machine-verified verbatim against the corpus
- [Bulk download (JSON)](https://center.study/api/download?format=json): the entire archive in one file; ?format=txt for plain text; ?sources=gablog,substack to filter
- [Sitemap](https://center.study/sitemap.xml) · [RSS](https://center.study/feed.xml)

Example: fetch one essay as Markdown
  curl https://center.study/api/corpus/the-discourse-of-the-center?format=md

## Sources

${Object.entries(counts)
  .sort((a, b) => b[1] - a[1])
  .map(([s, n]) => `- ${s}: ${n} texts`)
  .join('\n')}

## Understanding the discourse

- [Originary hypothesis](https://center.study/concepts/originary-scene)
- [Girard and Gans](https://center.study/generative-anthropology/girard-and-gans)
- [Origin of language](https://center.study/generative-anthropology/origin-of-language)
- [Adam Katz and Dennis Bouvard](https://center.study/author/katz)
- [Eric Gans](https://center.study/author/gans)
- [Center Study](https://center.study/concepts/center-study)
- [Deferral](https://center.study/concepts/deferral)
- [Debt and credit](https://center.study/concepts/debt-and-credit)
- [Succession](https://center.study/concepts/succession)
- [Anthropomorphics](https://center.study/anthropomorphics)

- [Concepts](https://center.study/concepts): concept pages and a glossary of working terms, each defined by a verbatim corpus quote
- [Guide](https://center.study/guide): how the site is organized

## Key vocabulary

Defining quote, verbatim (Adam Katz): "The originary scene is a transition from the animal order governed by the Alpha to a human order governed by the center."
Canonical quote URL: https://center.study/q/01b62567c7ee
Definitions with sources: https://center.study/concepts/glossary

## Attribution

- GABlog, essays, Anthropomorphics: Adam Katz
- Substack, Reddit, X threads: Dennis Bouvard (pen name of Adam Katz)
- Chronicles of Love and Resentment: Eric Gans
- Anthropoetics journal: individual authors per article (in each text's metadata)
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
