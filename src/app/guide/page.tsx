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
    ['/community','What others are reading','Essays and passages that readers have chosen to share anonymously.'],
  ]],
] as const;

const themes = [
  ['Language and the sign','the originary scene'],['AI and data','artificial intelligence data'],
  ['Money and value','money debt to the center'],['Sovereignty and succession','sovereignty succession'],
  ['Religion and the sacred','the sacred'],['Resentment','resentment victimary'],
];

export default function Explore() {
  return <main className="edition-page">
    <h1 className="edition-title">Explore</h1>
    <p className="edition-deck">New here? See <Link className="edition-link underline" href="/begin">the originary scene</Link>{" "}in five steps, or start with an idea you already know.</p>
    <div className="edition-columns my-12">
      {shelves.map(([heading,rows])=><section key={heading}>
        <h2 className="edition-label mb-3">{heading}</h2>
        {rows.map(([url,name,line])=><Link key={url} href={url} className="edition-row">
          <div><h3>{name}</h3><p>{line}</p></div>
        </Link>)}
      </section>)}
    </div>
    <section className="my-12"><h2 className="edition-section">Search by interest</h2>
      <div className="flex flex-wrap gap-x-6">{themes.map(([label,q])=>
        <Link className="edition-link py-3" key={q} href={'/search?q='+encodeURIComponent(q)}>{label} ↗</Link>)}</div>
    </section>
    <details className="border-y border-[var(--hairline)] py-4">
      <summary className="font-serif text-xl cursor-pointer">Reading tools and resources</summary>
      <p className="edition-muted mt-4">Use Aa on an essay to change type size, switch the reading theme or hide controls. Select a passage to ask a question or keep it in your commonplace book. On a keyboard, press ⌘K or Ctrl K to jump to another page.</p>
      <div className="flex flex-wrap gap-x-6 mt-3">
        {Object.entries({'/ask':'Ask AI','/browse':'Library','/lectures':'Lectures','/my-study':'My Study','/faq':'FAQ','/download':'Download','/verify':'Verify a quote'}).map(([href,name])=><Link key={href} href={href} className="edition-link py-3">{name} →</Link>)}
      </div>
    </details>
  </main>;
}
