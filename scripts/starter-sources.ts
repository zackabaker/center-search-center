// Prepared answers have a stricter contract than the live stream. Check the
// words the reader sees, in the paragraph the link actually opens. Derive
// source cards from those words, never from the retrieval candidate list.
import { postBySlug } from '../src/lib/tutor/context';
import { splitPostParagraphs } from '../src/lib/post-paragraphs';
import intro from '../src/data/talk-intro.json';
import type { KeptAnswer } from '../src/lib/tutor/kept';

const spaces = (s: string) => s.replace(/\s+/g, ' ').trim();
const words = (s: string) => spaces(s).split(' ').length;

export function starterSources(answer: string): KeptAnswer['sources'] {
  const sources: KeptAnswer['sources'] = [];
  let quoted = 0;
  let total = 0;
  for (const block of answer.trim().split(/\n\s*\n/)) {
    if (/^#{2,3} [^\n]{1,100}$/.test(block)) continue;
    const before = sources.length;
    const priorWords = quoted;
    const prose = block.replace(/"([^"\n]+)"\s*\(\[([^\]\n]+)\]\((\/[^\s)]+)\)\)/g, (_, quote: string, title: string, url: string) => {
      const [path, anchor] = url.split('#');
      const snippet = spaces(quote);
      const talk = /^\/intro-center-study-zack-baker#p\d{2}$/.test(url);
      const post = /^\/post\/[a-z0-9-]+#p-[1-9]\d*$/.test(url) && postBySlug(path.slice(6));
      const original = post ? splitPostParagraphs(post.content)[Number(anchor.slice(2)) - 1]
        : talk ? intro.blocks.find(b => b.kind === 'p' && b.id === anchor)?.text
          .replace(/\[([^\]]+)\]\(#[0-9]+\)/g, '$1').replaceAll('*', '') : undefined;
      if (!original || !spaces(original).includes(snippet)) throw Error('Inexact quotation at ' + url + ': ' + snippet);
      if (words(snippet) < 5) throw Error('Use a substantive quotation at ' + url);
      if (title !== (post ? post.title : 'Introduction to Center Study')) throw Error('Incorrect title at ' + url);
      sources.push({ title, url, source: post ? post.source : 'introduction', snippet });
      quoted += words(snippet);
      return '';
    });
    if (sources.length === before || /["“”]|\]\(\//.test(prose)) throw Error('Each paragraph needs directly cited quotations: ' + block.slice(0,90));
    total += quoted - priorWords + words(prose);
  }
  if (new Set(sources.map(s => s.snippet)).size < 5 || new Set(sources.map(s => s.url.split('#')[0])).size < 3 || quoted * 2 < total) {
    throw Error('Use at least five different quotations from three texts, with most of the answer in the authors’ words.');
  }
  return sources;
}
