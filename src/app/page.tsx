import OriginaryScene from '@/components/OriginaryScene';
import ContinueStudy from '@/components/ContinueStudy';
import CommunityFeed from '@/components/community/CommunityFeed';
import { PassageProvider } from '@/components/PassageReader';
import HomeSearch from '@/components/HomeSearch';
import RotatingEpigraph from '@/components/RotatingEpigraph';
import RandomPostButton from '@/components/RandomPostButton';
import Link from 'next/link';
import type { Metadata } from 'next';

// Self-canonical so indexable ?ref=/?from= variants consolidate to the root.
export const metadata: Metadata = {
  alternates: { canonical: 'https://center.study' },
};

export default function Home() {
  // sameAs identity graph — consolidates Adam Katz / Dennis Bouvard across the web
  // and lists generativeanthropology.com as an alternate of the same project.
  // NOTE: never put anthropoetics.ucla.edu here — sameAs asserts IDENTITY, and
  // that is Gans's journal, not Katz. It is referenced from the catalog node.
  const SAMEAS = [
    'https://dennisbouvard.substack.com',
    'https://www.amazon.com/Anthropomorphics-Originary-Grammar-Dennis-Bouvard/dp/0648690571',
    'https://www.reddit.com/user/bouvard1',
    'https://x.com/centerstudy_',
    'https://www.generativeanthropology.com',
  ];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['WebSite', 'DataCatalog'],
        '@id': 'https://center.study/#website',
        url: 'https://center.study',
        name: 'Center Study Center',
        alternateName: 'Center Study',
        description: 'The Adam Katz (Dennis Bouvard) archive — Center Study and Generative Anthropology: ~900 texts by Katz on the originary hypothesis, the center, deferral, and sovereignty, with Eric Gans\'s Chronicles of Love & Resentment and Anthropoetics included as reference material.',
        hasPart: {
          '@type': 'Collection',
          name: 'Reference: Chronicles of Love & Resentment and Anthropoetics',
          creator: { '@type': 'Person', name: 'Eric Gans', url: 'https://center.study/author/gans', sameAs: ['https://en.wikipedia.org/wiki/Eric_Gans', 'https://www.wikidata.org/wiki/Q5386556'] },
        },
        inLanguage: 'en',
        about: {
          '@type': 'DefinedTerm',
          name: 'Generative Anthropology',
          sameAs: ['https://en.wikipedia.org/wiki/Generative_anthropology', 'https://www.generativeanthropology.com'],
        },
        creator: [{ '@id': 'https://center.study/author/katz' }],
        potentialAction: {
          '@type': 'SearchAction',
          target: { '@type': 'EntryPoint', urlTemplate: 'https://center.study/search?q={search_term_string}' },
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'Person',
        '@id': 'https://center.study/author/katz',
        name: 'Adam Katz',
        alternateName: 'Dennis Bouvard',
        url: 'https://center.study/author/katz',
        mainEntityOfPage: 'https://center.study/author/katz',
        description: 'Originary thinker; founder of Center Study and author of Anthropomorphics and the GABlog. Writes applied work under the pen name Dennis Bouvard.',
        knowsAbout: ['Generative Anthropology', 'the originary hypothesis', 'the center', 'deferral', 'sovereignty', 'political theology'],
        sameAs: SAMEAS,
      },
      {
        '@type': 'Person',
        '@id': 'https://center.study/author/bouvard',
        name: 'Dennis Bouvard',
        alternateName: 'Adam Katz',
        url: 'https://center.study/author/bouvard',
        mainEntityOfPage: 'https://center.study/author/bouvard',
        description: 'Pen name for Adam Katz\'s applied Center Study writing on Substack.',
        sameAs: SAMEAS,
      },
      {
        '@type': 'Book',
        '@id': 'https://center.study/post/anthropomorphics-book#book',
        name: 'Anthropomorphics: An Originary Grammar of the Center',
        author: { '@id': 'https://center.study/author/bouvard' },
        url: 'https://center.study/post/anthropomorphics-book',
        sameAs: 'https://www.amazon.com/Anthropomorphics-Originary-Grammar-Dennis-Bouvard/dp/0648690571',
        inLanguage: 'en',
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <main className="edition-home">
        <header className="edition-lead">
          <h1>Center Study Center</h1>
          <RotatingEpigraph />
        </header>
        <div className="edition-search">
          <PassageProvider><HomeSearch /></PassageProvider>
        </div>
        <div className="edition-figure">
          <OriginaryScene compact />
        </div>
        <section className="edition-doors">
          <div className="hidden md:block"><ContinueStudy /></div>
          <h2 className="edition-section">Start here</h2>
          <Link href="/begin" className="edition-row">
            <div><h3>How language begins</h3><p>The originary hypothesis in five gestures.</p></div>
          </Link>
          <Link href="/intro-center-study-zack-baker" className="edition-row">
            <div><h3>Introduction to Center Study</h3><p>Zack Baker’s Avalon talk, with slides.</p></div>
          </Link>
          <Link href="/concepts" className="edition-row">
            <div><h3>Concepts</h3><p>Terms, examples and original passages.</p></div>
          </Link>
        </section>
        <div className="edition-lower edition-columns">
          <RandomPostButton />
          <CommunityFeed compact />
        </div>
      </main>
    </>
  );
}
