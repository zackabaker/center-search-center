import { notFound, permanentRedirect } from 'next/navigation';
import Link from 'next/link';
import { GLOSSARY, type GlossaryEntry } from '@/data/guide/glossary';
import { getPublicPosts } from '@/lib/parser';
import ConceptExplanation from '@/components/ConceptExplanation';
import GoBack from '@/components/GoBack';
import type { Metadata } from 'next';

// Real author of the defining quote's source — venue alone misattributes
// (Anthropoetics is multi-author). Katz definitions lead by policy; the rare
// non-Katz definition renders labeled, with a gray rule (amber is Katz's).
function definitionAuthor(defSlug: string): string {
  const post = getPublicPosts().find((p) => p.slug === defSlug);
  const a = (post?.author ?? '').trim();
  if (a) return a;
  return post?.source === 'chronicle' || post?.source === 'ap' ? 'Eric Gans' : 'Adam Katz';
}

const SOURCE_COLORS: Record<string, string> = {
  GABlog: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  Substack: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  Essay: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  Book: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  Chronicles: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  'AP Journal': 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
};

function clipDescription(text: string, max = 160): string {
  if (text.length <= max) return text;
  return text.slice(0, max).replace(/\s+\S*$/, '') + '…';
}

export async function termMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const entry = GLOSSARY.find((e) => e.slug === slug);
  if (!entry || entry.concept) return {};
  return {
    title: `${entry.term}: meaning in Generative Anthropology`,
    description: clipDescription(`“${entry.definitionQuote}” — ${entry.definitionSource}`),
    alternates: { canonical: `https://center.study/concepts/${slug}` },
  };
}

export default async function TermPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const entry = GLOSSARY.find((e) => e.slug === slug);
  if (!entry) notFound();

  // Terms with a full concept treatment live there — one canonical page per term.
  if (entry.concept) permanentRedirect(`/concepts/${entry.concept}`);

  const definedTermJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'DefinedTerm',
    '@id': `https://center.study/concepts/${slug}#term`,
    name: entry.term,
    description: entry.definitionQuote,
    url: `https://center.study/concepts/${slug}`,
    inDefinedTermSet: 'https://center.study/concepts',
    subjectOf: {
      '@type': 'CreativeWork',
      name: entry.definitionSource,
      url: `https://center.study/post/${entry.definitionSlug}`,
    },
  };
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Concepts', item: 'https://center.study/concepts' },
      { '@type': 'ListItem', position: 2, name: entry.term, item: `https://center.study/concepts/${slug}` },
    ],
  };

  return (
    <main className="max-w-3xl w-full mx-auto px-4 py-8 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(definedTermJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      <GoBack fallback="/concepts" label="← Back" />

      <p className="text-[11px] font-mono uppercase tracking-widest text-gray-400 dark:text-gray-500 mt-6 mb-2">
        Concept
      </p>
      <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-gray-900 dark:text-white mb-1.5">
        {entry.term}
      </h1>
      <p className="text-xs text-gray-400 dark:text-gray-500 tabular-nums">
        used in {entry.posts} texts across the archive
      </p>

      <div className="mb-8"><ConceptExplanation term={entry.term} /></div>

      <TermSources entry={entry} />

      {/* Onward */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-6 border-t border-gray-100 dark:border-gray-800 text-sm">
        <Link
          href="/concepts"
          className="text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
        >
          All concepts
        </Link>
      </div>
    </main>
  );
}

function TermSources({ entry }: { entry: GlossaryEntry }) {
  const defAuthor = definitionAuthor(entry.definitionSlug);
  const katzDefined = defAuthor.startsWith('Adam Katz');

  return (
    <>
      {/* The verbatim defining quote — Katz's words lead (amber); the rare
          non-Katz definition takes a gray rule and an explicit author. */}
      <blockquote className={`border-l-2 pl-4 sm:pl-5 mb-10 ${katzDefined ? 'border-amber-600 dark:border-amber-500' : 'border-gray-300 dark:border-gray-600'}`}>
        <p
          className="text-gray-900 dark:text-gray-100 leading-relaxed text-lg sm:text-xl"
          style={{ fontFamily: 'var(--prose-font-family)' }}
        >
          &ldquo;{entry.definitionQuote}&rdquo;
        </p>
        <footer className="mt-2">
          <Link
            href={`/post/${entry.definitionSlug}`}
            className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 hover:underline transition-colors"
          >
            — {katzDefined ? '' : `${defAuthor}, `}{entry.definitionSource}
          </Link>
        </footer>
      </blockquote>

      {/* Usage from the corpus */}
      {entry.passages.length > 0 && (
        <section className="mb-10">
          <p className="text-[11px] font-mono uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-4">
            In use
          </p>
          <div className="space-y-5">
            {entry.passages.map((p, i) => (
              <blockquote key={i} className="border-l-2 border-gray-200 dark:border-gray-700 pl-4">
                <p
                  className="text-[15px] text-gray-600 dark:text-gray-400 italic leading-relaxed"
                  style={{ fontFamily: 'var(--prose-font-family)' }}
                >
                  &ldquo;{p.text}&rdquo;
                </p>
                <footer className="mt-1.5">
                  <Link
                    href={`/post/${p.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors group"
                  >
                    <span className={`px-1.5 py-0.5 rounded font-medium ${SOURCE_COLORS[p.source] ?? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'}`}>
                      {p.source}
                    </span>
                    <span className="group-hover:underline min-w-0 break-words sm:max-w-[320px] sm:truncate">{p.title}</span>
                  </Link>
                </footer>
              </blockquote>
            ))}
          </div>
        </section>
      )}

      {/* Key texts */}
      {entry.sources.length > 0 && (
        <section className="mb-10">
          <p className="text-[11px] font-mono uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-4">
            Key texts
          </p>
          <ul className="space-y-2">
            {entry.sources.map((s) => (
              <li key={s.slug}>
                <Link
                  href={`/post/${s.slug}`}
                  className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors group"
                >
                  <span className={`px-1.5 py-0.5 rounded text-[11px] font-medium ${SOURCE_COLORS[s.source] ?? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'}`}>
                    {s.source}
                  </span>
                  <span className="group-hover:underline">{s.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

// Keep the original definitions and source lists for vocabulary that shares
// a concept page. Only the selected term expands on smaller screens.
export function RelatedTerms({ slug, quote }: { slug: string; quote?: string }) {
  const entries = GLOSSARY.filter(e => e.concept === slug && e.definitionQuote !== quote);
  if (!entries.length) return null;
  return (
    <section className="mb-10">
      <h2 className="text-xs font-mono tracking-widest uppercase mb-3">Related definitions</h2>
      {entries.map(entry => (
        <details key={entry.slug} id={'term-' + entry.slug} className="border-t border-[var(--hairline)]">
          <summary className="cursor-pointer font-serif text-lg py-3 text-[var(--accent)]">{entry.term}</summary>
          <TermSources entry={entry} />
        </details>
      ))}
    </section>
  );
}
