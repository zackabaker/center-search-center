import { getPublicPosts } from './parser';
import { postTime } from './dates';

// Each selection pins the beginning of a specific sentence. A changed source
// must be reviewed, never paraphrased or replaced by another search hit.
export const readings = [
  {
    id: 'girard-and-gans',
    title: 'René Girard and Eric Gans on mimesis and sacrifice',
    concepts: ['mimesis', 'scapegoating', 'ritual'],
    passages: [
      ['composition-pedagogy', 'According to Gans’ hypothesis, the origin of human language'],
      ['the-holy-grammar-of-presence', 'Gans had already re-situated scapegoating'],
      ['the-marginal-anthropomorph', 'Gans counters Girard’s theory of myth'],
      ['originary-grammar-and-post-sacrificial-semiotic-agency', 'For Rene Girard’s mimetic theory, scapegoating'],
    ],
  },
  {
    id: 'origin-of-language',
    title: 'The origin of language and the first sign',
    concepts: ['originary-scene', 'the-sign', 'originary-grammar'],
    passages: [
      ['anthropomorphics-origin-and-hypothesis', 'The originary hypothesis, advanced by Eric Gans'],
      ['anthropomorphics-a-grammar-of-the-social', 'Gans, in _The Origin of Language_'],
      ['the-algorithm-as-originary-stack', 'Algorithmic governance renders transparent'],
      ['within-language', 'Ultimately, originary thinking is a way of tracing'],
      ['idioms-of-inquiry', 'Any new way of thinking would do this'],
    ],
  },
];
export function selection(id: string) {
  const reading = readings.find((r) => r.id === id);
  if (!reading) return;
  const posts = getPublicPosts();
  const quotes = reading.passages
    .flatMap(([slug, start]) => {
      const p = posts.find((p) => p.slug === slug);
      const text = p?.content
        .replace(/\s+/g, ' ')
        .split(/(?<=[.!?]) /)
        .find((s) => s.startsWith(start));
      return p && text ? [{ slug, text, date: p.date, title: p.title, author: p.author }] : [];
    })
    .sort((a, b) => (postTime(a.date) ?? Infinity) - (postTime(b.date) ?? Infinity));
  if (quotes.length >= 3) return { ...reading, quotes };
}

/** Link to a passage: the post, opened at the quoted sentence. */
export function passageHref(slug: string, sentence: string): string {
  return `/post/${slug}?q=${encodeURIComponent(sentence.split(/\s+/).slice(0, 8).join(' '))}`;
}
