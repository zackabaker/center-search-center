import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  alternates: { canonical: 'https://center.study/guide' },
  title: 'Explore',
  description: 'Find a concept, follow a question or trace the intellectual lineage of Center Study.',
};

const shelves = [
  ['The ideas',[
    ['/concepts','Concepts','Definitions, examples and the passages behind them.'],
    ['/topics','Topics','Groups of essays on subjects from AI to sovereignty.'],
    ['/lineage','The lineage','Follow the connections between thinkers.'],
    ['/generative-anthropology','Generative Anthropology','How could the first sign have come into being?'],
  ]],
  ['Ways to read',[
    ['/guide/reading-paths','Reading paths','Follow a single question through a sequence of texts.'],
    ['/begin#generate','Build a reading path','Choose the problems you want to work on.'],
    ['/companies','On companies','Passages on the forms a company can take.'],
    ['/community','What others are reading','Recently read essays and popular highlights.'],
  ]],
] as const;

const themes = [
  ['What does money record?', 'money'],
  ['Why is deferral generative?', 'deferral'],
  ['Why do we want what others want?', 'mimesis'],
  ['What does liberalism obscure about power?', 'liberalism'],
  ['How does a gesture become a sign?', 'the-sign'],
  ['Why does succession matter?', 'succession'],
] as const;
import { getConceptArticle } from '@/lib/concept-article';
import { PassageProvider } from '@/components/PassageReader';
import ConceptPassage from '../concepts/ConceptPassage';

export default function Explore() {
  return <main className="edition-page">
    <h1 className="edition-title">Explore</h1>
    <p className="edition-deck">New here? <Link className="edition-link underline" href="/begin">Quick start →</Link></p>
    <PassageProvider>
      <section className="mt-10">
        <h2 className="edition-label mb-3">Follow a question</h2>
        {themes.map(([label,slug]) => {
          const article = getConceptArticle(slug)!;
          return <details key={slug} className="border-t border-[var(--hairline)] py-1">
            <summary className="cursor-pointer py-3 font-serif text-xl sm:text-2xl">{label}</summary>
            <div className="max-w-2xl pb-4">
              <ConceptPassage passage={article.definition} />
              <p className="edition-muted">{article.essential[0].cue}</p>
              <Link className="edition-link inline-block py-3 mr-6" href={'/concepts/'+slug+'/explanation'}>Explore {article.term} →</Link>
              <Link className="edition-link inline-block py-3" href={article.definition.url}>Read the essay →</Link>
            </div>
          </details>;
        })}
      </section>
    </PassageProvider>
    <div className="edition-columns my-12">
      {shelves.map(([heading,rows])=><section key={heading}>
        <h2 className="edition-label mb-3">{heading}</h2>
        {rows.map(([url,name,line])=><Link key={url} href={url} className="edition-row">
          <div><h3>{name}</h3><p>{line}</p></div>
        </Link>)}
      </section>)}
    </div>
    <details className="border-y border-[var(--hairline)] py-4">
      <summary className="font-serif text-xl cursor-pointer">Reading tools and resources</summary>
      <p className="edition-muted mt-4">Use Aa on an essay to change type size, switch the reading theme or hide controls. Select a passage to ask a question or save it to My Study. On a keyboard, press ⌘K or Ctrl K to jump to another page.</p>
      <div className="flex flex-wrap gap-x-6 mt-3">
        {Object.entries({'/ask':'Ask AI','/browse':'Library','/lectures':'Lectures','/my-study':'My Study','/faq':'FAQ','/download':'Download','/verify':'Verify a quote'}).map(([href,name])=><Link key={href} href={href} className="edition-link py-3">{name} →</Link>)}
      </div>
    </details>
  </main>;
}
