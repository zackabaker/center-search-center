import type { Metadata } from 'next';
import Link from 'next/link';
import { READING_PATHS } from '@/data/guide/reading-paths';

export const metadata: Metadata = {
  alternates: { canonical: 'https://center.study/guide/reading-paths' },
  title: 'Reading paths',
  description: 'Guided sequences through the Center Study archive.',
};

const prompts: Record<string,string> = {
  'start-here':'How can the origin of language help explain power, desire and social order?',
  'lectures':'Hear the argument unfold from the origin of language to the first sign.',
  'foundation':'What does a group do in the instant before a fight breaks out?',
  'sacred-and-social':'How does shared attention become ritual?',
  'political':'What does the choice of a successor tell us about an institution?',
  'juridical':'Who decides what counts as an act and what counts as an accident?',
  'debt-credit-economic':'What do we owe before we ever borrow money?',
  'language-and-grammar':'How do we get from pointing at something to making a statement about it?',
  'technology-and-scenic-design':'What does a technology teach us to notice?',
  'self-referential':'How does Center Study put its own ideas to work?',
};

export default function ReadingPathsPage() {
  const paths = READING_PATHS.toSorted((a,b)=>Number(b.slug==='start-here')-Number(a.slug==='start-here'));
  return <main className="edition-page">
    <Link href="/guide" className="edition-link text-sm">← Explore</Link>
    <h1 className="edition-title">Reading paths</h1>
    <p className="edition-deck">Follow a question through the archive, or <Link className="edition-link underline" href="/begin#generate">build a path of your own</Link>.</p>
    <div className="mt-10">{paths.map(p=>
      <Link key={p.slug} href={'/guide/reading-paths/'+p.slug} className="edition-row">
        <div className="flex-1"><h2>{p.title}</h2><p>{prompts[p.slug]}</p></div>
        <span className="text-sm text-[var(--ink-2)]">{p.posts.length} texts</span>
      </Link>)}</div>
  </main>;
}
