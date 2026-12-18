import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { cache } from 'react';
import { conceptParams } from '@/data/guide/concept-directory';
import { conceptNotes } from '@/data/guide/concept-notes';
import { GLOSSARY } from '@/data/guide/glossary';
import { getConceptArticle } from '@/lib/concept-article';
import { conceptSlugForTitle } from '@/lib/query-shape';
import { PassageProvider, PinnedButton } from '@/components/PassageReader';
import ConceptExplanation from '@/components/ConceptExplanation';
import GoBack from '@/components/GoBack';
import ConceptPassage from '../ConceptPassage';
import MoreSources from '../MoreSources';
import { ShareTerm } from '@/components/ConceptDirectory';

export function generateStaticParams() {
  return conceptParams();
}

type Props = { params: Promise<{ slug: string }> };
const load = cache((slug: string) => {
  const article = getConceptArticle(slug);
  if (article) return article;
  const alias = GLOSSARY.find(e => e.slug === slug)?.concept;
  if (alias) permanentRedirect('/concepts/' + alias);
  notFound();
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { term, definition } = load(slug);
  const quote = definition.text.replace(/\s+/g, ' ');
  return {
    title: term + ' in Center Study',
    description: quote.length <= 160 ? quote : quote.slice(0, 160).replace(/\s+\S*$/, '') + '…',
    alternates: { canonical: 'https://center.study/concepts/' + slug },
  };
}

const label = 'text-[13px] font-medium uppercase tracking-[0.115em] text-[var(--ink-2)]';
const section = 'border-t border-[var(--hairline)] pt-5 mt-8';
const body = 'mt-2.5 font-serif text-[1.16rem] leading-[1.55] sm:text-xl';

export default async function ConceptPage({ params }: Props) {
  const { slug } = await params;
  const article = load(slug);
  const { term, definition, related, essential } = article;
  const notes = conceptNotes[slug];
  const url = 'https://center.study/concepts/' + slug;

  // Citations, share cards and metadata draw from primary materials only.
  const schema = [
    {
      '@context': 'https://schema.org', '@type': 'DefinedTerm', '@id': url + '#term',
      name: term, description: definition.text, url, inDefinedTermSet: 'https://center.study/concepts',
      subjectOf: { '@type': 'CreativeWork', name: definition.title, url: 'https://center.study' + definition.url },
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [['Home', 'https://center.study'], ['Concepts', 'https://center.study/concepts'], [term, url]]
        .map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
    },
  ];

  return (
    <main className="mx-auto w-full max-w-[45rem] px-5 pb-16 pt-3 sm:pt-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      <PassageProvider>
        <nav aria-label="Concept navigation" className="flex items-center gap-4 text-sm text-[var(--ink-2)]">
          <GoBack fallback="/concepts" className="min-h-11 hover:underline" />
          <Link className="mr-auto inline-flex min-h-11 items-center hover:underline" href="/concepts">All concepts</Link>
          <PinnedButton />
          <ShareTerm slug={slug} term={term} />
        </nav>
        <header className="mt-6 sm:mt-10">
          <div className={'flex items-center gap-2 ' + label}>
            <span aria-hidden className="size-2 rounded-full bg-[var(--center)]" />
            Concept · AI-assisted study note
          </div>
          <h1 className="mt-2 font-serif text-[2.6rem] font-medium leading-[1.06] tracking-tight [overflow-wrap:anywhere] sm:text-[3.5rem]">{term}</h1>
          <p className="mt-4 font-serif text-[1.32rem] leading-[1.42] text-[var(--foreground)] sm:text-2xl">{notes.intro}</p>
          <ConceptExplanation term={term} slug={conceptSlugForTitle(term)} />
        </header>
        <section className={section}>
          <h2 className={label}>An example</h2>
          <p className={body}>{notes.example}</p>
          <h2 className={'mt-6 ' + label}>Why it matters</h2>
          <p className={body}>{notes.stakes}</p>
        </section>
        <section className={section}>
          <h2 className={label}>In the original text</h2>
          <ConceptPassage passage={definition} />
        </section>
        <section className={section}>
          <h2 className={label}>Essential reading</h2>
          <ol className="divide-y divide-[var(--hairline)]">
            {essential.map(({ slug: id, title, url, cue }, i) => (
              <li key={id}>
                <Link href={url} prefetch={false} className="group flex gap-4 py-4">
                  <span aria-hidden className="pt-1 text-sm tabular-nums text-[var(--ink-2)]">0{i + 1}</span>
                  <span className="min-w-0">
                    <span className="block font-serif text-xl font-medium leading-tight text-[var(--accent)] group-hover:underline sm:text-2xl">{title} →</span>
                    <span className="mt-1 block text-[15px] leading-relaxed text-[var(--ink-2)]">{cue}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          <MoreSources article={article} />
        </section>
        <section className={section}>
          <h2 className={label}>Related concepts</h2>
          <ul className="mt-2 flex flex-wrap gap-x-6">
            {related.map(x => <li key={x.slug}>
              <Link href={'/concepts/' + x.slug} prefetch={false} className="inline-flex min-h-11 items-center py-1 font-serif text-lg text-[var(--accent)] hover:underline">{x.term} →</Link>
            </li>)}
          </ul>
        </section>
      </PassageProvider>
    </main>
  );
}
