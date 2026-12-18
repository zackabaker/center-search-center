import { CONCEPTS } from './concepts';
import definitions from './concept-glossary.json';
import { GLOSSARY } from './glossary';

const quotes: Record<string, { definitionQuote?: string }> = definitions;

// Keep full passages server-side. A working term that points to a longer
// treatment stays discoverable under its own name, with just one destination.
export const directory = [
  ...CONCEPTS.map(c => ({
    slug: c.slug, term: c.title,
    quote: quotes[c.slug]?.definitionQuote || c.passages[0]?.text || '',
    aliases: GLOSSARY.filter(e => e.concept === c.slug).map(({ term, slug }) => ({ term, slug })),
  })),
  ...GLOSSARY.filter(e => !e.concept).map(e => ({
    slug: e.slug, term: e.term, quote: e.definitionQuote, aliases: [],
  })),
].map(e => ({ ...e, sortName: e.term.replace(/^The /i, '') }))
  .sort((a, b) => a.sortName.localeCompare(b.sortName, 'en'));

export const conceptParams = () => directory.map(({ slug }) => ({ slug }));
