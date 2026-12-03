import { getAllPosts } from '@/lib/parser';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import type { Metadata } from 'next';
import GoBack from '@/components/GoBack';
import type { ContentSource } from '@/lib/types';

import type { Post } from '@/lib/types';
import { parsePostDate } from '@/lib/dates';

interface AuthorProfile {
  name: string;
  altName?: string;
  bio: string;
  // Which posts belong to this author. Either by source (the whole corpus is
  // Katz's) or by an explicit byline match (co-authored work).
  selectPosts: (all: Post[]) => Post[];
  sources: ContentSource[];
  links: { label: string; href: string }[];
  /** Off-site identity links (X, Substack, publisher). External URLs also feed
   *  the Person JSON-LD's sameAs, tying the identity together for crawlers. */
  elsewhere?: { label: string; href: string; /** false = a site about the work, not the person (kept out of sameAs) */ sameAs?: boolean }[];
  /** Title for search engines when the bare name says too little. */
  seoTitle?: string;
  /** A verbatim defining sentence of the author's own, shown under the name. */
  lead?: { text: string; slug: string };
  /** Texts to read first, in order (slugs). */
  startHere?: string[];
  /** Verbatim passages by another author about this one. */
  onThem?: { heading: string; passages: { text: string; slug: string }[] };
  /** Books, newest last: title (with subtitle), first-publication year. */
  books?: { title: string; year: number }[];
  /** On-site pages authored by this person that live outside the post corpus
   *  (talks, standalone essays) — listed in their own section above the posts. */
  featured?: { label: string; href: string; date?: string; tag?: string }[];
  /** Reference-tier author — work hosted as source material, not the archive's own voice. */
  tier?: 'reference';
}

// Unified author: Adam Katz writes as himself (GABlog, Essays, Book)
// and as Dennis Bouvard (Substack, Threads). Both names → same page.
const KATZ: AuthorProfile = {
  name: 'Adam Katz',
  altName: 'Dennis Bouvard',
  bio: 'Adam Katz writes the GABlog, academic essays and articles, and the book Anthropomorphics: An Originary Grammar of the Center (Imperium Press, 2020). On Substack, Reddit, and X he writes under the pen name Dennis Bouvard.',
  sources: ['gablog', 'pdf', 'book', 'substack', 'reddit', 'twitter'] as ContentSource[],
  selectPosts: (all) =>
    all.filter((p) => (['gablog', 'pdf', 'book', 'substack', 'reddit', 'twitter'] as string[]).includes(p.source)),
  links: [
    { label: 'GABlog', href: '/browse/gablog' },
    { label: 'Substack', href: '/browse/substack' },
    { label: 'Essays & Articles', href: '/browse/pdf' },
    { label: 'Threads & Q&A', href: '/browse/threads' },
  ],
  elsewhere: [
    { label: '@bouvard38829538', href: 'https://x.com/bouvard38829538' },
    { label: 'Substack', href: 'https://dennisbouvard.substack.com' },
    { label: 'Anthropomorphics (Imperium Press)', href: 'https://amazon.com/dp/0648690571' },
  ],
};

// Zack Baker — co-author with Adam Katz of "There Is No Economy…" and the
// builder of the Center Study archive. His page collects the work he is
// credited on (matched by byline).
const BAKER: AuthorProfile = {
  name: 'Zack Baker',
  bio: 'Zack Baker is the creator and maintainer of center.study.',
  sources: ['pdf'] as ContentSource[],
  // Matched by byline. The essay exists in two source-copies (our clean reading
  // copy under `pdf` and the raw Anthropoetics-journal copy under `ap`); show
  // only the canonical `pdf` one so the work isn't listed twice.
  selectPosts: (all) => all.filter((p) => /\bzack baker\b/i.test(p.author ?? '') && p.source !== 'ap'),
  links: [{ label: 'Essays & Articles', href: '/browse/pdf' }],
  elsewhere: [
    { label: '@zackabaker', href: 'https://x.com/zackabaker' },
    { label: 'Substack', href: 'https://zackbaker.substack.com' },
    { label: 'There Is No Economy…', href: '/there-is-no-economy' },
  ],
  featured: [
    {
      label: 'Introduction to Center Study — the Avalon Institute Exposition talk (slides and transcript)',
      href: '/intro-center-study-zack-baker',
      date: '2026-10-30',
      tag: 'Talk',
    },
  ],
};

// Eric Gans — founder of Generative Anthropology. His "Chronicles of Love and
// Resentment" (the chronicle source) anchor the field center.study extends.
const GANS: AuthorProfile = {
  name: 'Eric Gans',
  bio: 'Eric Gans introduced the originary hypothesis in The Origin of Language (1981), founded the journal Anthropoetics in 1995, and has written the "Chronicles of Love and Resentment" since 1995.',
  sources: ['chronicle', 'ap'] as ContentSource[],
  selectPosts: (all) => all.filter((p) => p.source === 'chronicle' || /\beric gans\b/i.test(p.author ?? '')),
  links: [
    { label: 'Chronicles of Love and Resentment', href: '/browse/chronicle' },
    { label: 'Anthropoetics Journal', href: '/browse/ap' },
  ],
  // Owner direction, 2026-12-03: say what the page holds in the title Google
  // shows (it ranked ~6 for "eric gans" with no clicks under the bare name).
  seoTitle: 'Eric Gans: Chronicles of Love and Resentment',
  // Owner-approved 2026-12-03 (verbatim; a stray space before the period,
  // left by the source's italics, is dropped).
  lead: {
    text: 'The originary hypothesis states that the origin of representation, including language, ritual, and “culture” in general, takes place as an event.',
    slug: 'clr-314',
  },
  startHere: ['clr-1', 'clr-37', 'clr-215', 'clr-312', 'clr-353', 'clr-863'],
  onThem: {
    heading: 'Adam Katz on Eric Gans',
    passages: [
      { slug: 'composition-pedagogy', text: 'According to Gans’ hypothesis, the origin of human language lies in an event in which (borrowing from the mimetic theory of Rene Girard) the threat of a catastrophic mimetic crisis is warded off by what Gans calls the “aborted gesture of appropriation” of the central object which has triggered the mimetic rivalry.' },
      { slug: 'virality-and-sovereignty', text: 'Rather, as Gans has shown, the first sign must have been an ostensive sign, designating a desired object and signifying the community’s deferral of appropriation of that object.' },
      { slug: 'tradition-conserved-is-sovereignty-conserved', text: 'As Eric Gans has shown, first of all in The Origin of Language, there is a tension between the ritual and signifying dimensions, respectively, on the originary scene and onward.' },
    ],
  },
  // English-language books on Generative Anthropology, as listed in the
  // bibliography of Gans's Wikipedia article (checked 2026-12-03).
  books: [
    { title: 'The Origin of Language: A Formal Theory of Representation', year: 1981 },
    { title: 'The End of Culture: Toward a Generative Anthropology', year: 1985 },
    { title: 'Science and Faith: The Anthropology of Revelation', year: 1990 },
    { title: 'Originary Thinking: Elements of Generative Anthropology', year: 1993 },
    { title: 'Signs of Paradox: Irony, Resentment, and Other Mimetic Structures', year: 1997 },
    { title: 'The Scenic Imagination: Originary Thinking from Hobbes to the Present Day', year: 2007 },
    { title: 'A New Way of Thinking: Generative Anthropology in Religion, Philosophy, Art', year: 2011 },
    { title: 'The Girardian Origins of Generative Anthropology', year: 2012 },
    { title: 'The First Shall Be the Last: Rethinking Antisemitism (with Adam Katz)', year: 2015 },
    { title: 'The Origin of Language: A New Edition', year: 2019 },
  ],
  // Anthropoetics moved from anthropoetics.ucla.edu (no longer resolves) to
  // anthropoetics.org in late 2026.
  elsewhere: [
    { label: 'Chronicles at Anthropoetics', href: 'https://anthropoetics.org/chronicles-home/', sameAs: false },
    { label: 'Anthropoetics', href: 'https://anthropoetics.org/', sameAs: false },
    { label: 'Wikipedia', href: 'https://en.wikipedia.org/wiki/Eric_Gans' },
    { label: 'Wikidata', href: 'https://www.wikidata.org/wiki/Q5386556' },
  ],
  tier: 'reference',
};

const PROFILES: Record<string, AuthorProfile> = { katz: KATZ, baker: BAKER, gans: GANS };

const SOURCE_LABELS: Record<ContentSource, string> = {
  substack:  'Substack',
  gablog:    'GABlog',
  book:      'Anthropomorphics',
  pdf:       'Essays & Articles',
  reddit:    'Reddit',
  twitter:   'X / Twitter',
  chronicle: 'Chronicles of Love and Resentment',
  ap:        'Anthropoetics Journal',
};

const SOURCE_COLORS: Record<ContentSource, string> = {
  substack:  'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  gablog:    'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  book:      'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  pdf:       'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  reddit:    'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  twitter:   'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  chronicle: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
  ap:        'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
};

const SOURCE_PEN_NAME: Partial<Record<ContentSource, string>> = {
  substack: 'as Dennis Bouvard',
  reddit:   'as Dennis Bouvard',
  twitter:  'as Dennis Bouvard',
};

const REDIRECT_HANDLES = ['bouvard', 'katz-bouvard'];
const VALID_HANDLES = [...Object.keys(PROFILES), ...REDIRECT_HANDLES];

export async function generateStaticParams() {
  return VALID_HANDLES.map((name) => ({ name }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ name: string }>;
}): Promise<Metadata> {
  const { name } = await params;
  if (REDIRECT_HANDLES.includes(name) || name === 'katz') {
    return {
      title: 'Adam Katz (Dennis Bouvard)',
      description: KATZ.bio,
      alternates: { canonical: 'https://center.study/author/katz' },
    };
  }
  const profile = PROFILES[name];
  if (!profile) return { title: 'Author not found' };
  return {
    title: profile.seoTitle ?? profile.name,
    description: profile.bio,
    alternates: { canonical: `https://center.study/author/${name}` },
  };
}

export const revalidate = 3600;

export default async function AuthorPage({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name } = await params;

  // Canonicalize — bouvard and katz-bouvard redirect to katz
  if (REDIRECT_HANDLES.includes(name)) {
    redirect('/author/katz');
  }

  const profile = PROFILES[name];
  if (!profile) notFound();

  const allPosts = getAllPosts();

  const posts = profile
    .selectPosts(allPosts)
    .sort((a, b) => {
      const ta = parsePostDate(a.date)?.getTime() ?? null;
      const tb = parsePostDate(b.date)?.getTime() ?? null;
      if (ta !== null && tb !== null) return tb - ta;
      if (ta !== null) return -1;
      if (tb !== null) return 1;
      return a.title.localeCompare(b.title);
    });

  // Group by source in the order we care about
  const bySource: [ContentSource, typeof posts][] = profile.sources
    .map((src) => [src, posts.filter((p) => p.source === src)] as [ContentSource, typeof posts])
    .filter(([, ps]) => ps.length > 0);

  const totalCount = posts.length;

  // Off-site profile URLs tie the identity together for crawlers (sameAs);
  // on-site paths in `elsewhere` are navigation, not identity — leave them out.
  const sameAs = (profile.elsewhere ?? [])
    .filter((l) => l.href.startsWith('https://') && l.sameAs !== false)
    .map((l) => l.href);

  const personJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `https://center.study/author/${name}`,
    name: profile.name,
    ...(profile.altName ? { alternateName: profile.altName } : {}),
    description: profile.bio,
    url: `https://center.study/author/${name}`,
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };

  // Dates come in several shapes ("Saturday, November 8th, 2025" for the
  // Chronicles), which new Date() can't read — parse them properly.
  const yearOf = (p: Post) => parsePostDate(p.date)?.getFullYear() ?? null;
  const bySlug = new Map(allPosts.map((p) => [p.slug, p]));
  const lead = profile.lead && bySlug.get(profile.lead.slug)
    ? { slug: profile.lead.slug, title: bySlug.get(profile.lead.slug)!.title, year: yearOf(bySlug.get(profile.lead.slug)!) }
    : null;
  const startHere = (profile.startHere ?? []).map((sl) => bySlug.get(sl)).filter((p): p is Post => !!p);
  const onThem = profile.onThem
    ? profile.onThem.passages
        .map((q) => ({ ...q, post: bySlug.get(q.slug) }))
        .filter((q): q is typeof q & { post: Post } => !!q.post)
    : [];

  return (
    <main className="max-w-4xl w-full mx-auto px-4 pt-8 pb-24 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, '\\u003c') }} />
      <div className="mb-6">
        <GoBack fallback="/browse" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700 font-medium transition-colors text-sm" />
      </div>

      {/* Author header */}
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-1">
          {profile.name}
        </h1>
        {profile.tier === 'reference' && (
          <p className="text-[11px] font-mono uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2">
            Reference author — center.study is the Adam Katz archive; this work is hosted as source material
          </p>
        )}
        {profile.altName && (
          <p className="text-sm text-gray-400 dark:text-gray-500 mb-3">
            also writes as <span className="text-gray-600 dark:text-gray-300 font-medium">{profile.altName}</span>
          </p>
        )}
        {lead && (
          <figure className="max-w-2xl mb-5 border-l-2 border-gray-900 dark:border-gray-200 pl-4">
            <blockquote className="font-serif text-[1.25rem] leading-[1.45] text-gray-900 dark:text-gray-100">
              &ldquo;{profile.lead!.text}&rdquo;
            </blockquote>
            <figcaption className="mt-1.5 text-sm text-gray-500 dark:text-gray-400">
              {'— '}{profile.name}{', '}
              <Link href={`/post/${lead.slug}`} className="underline underline-offset-2 hover:text-gray-900 dark:hover:text-white">{lead.title}</Link>
              {lead.year ? ` (${lead.year})` : ''}
            </figcaption>
          </figure>
        )}
        <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed max-w-2xl mb-5">
          {profile.bio}
        </p>
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs text-gray-400 dark:text-gray-500 px-2 py-1 rounded-lg bg-gray-100 dark:bg-gray-800">
            {totalCount.toLocaleString()} {totalCount === 1 ? 'text' : 'texts'}
          </span>
          {profile.links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-xs px-2 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              Browse {l.label} →
            </Link>
          ))}
        </div>
        {profile.elsewhere && profile.elsewhere.length > 0 && (
          <div className="flex flex-wrap gap-2 items-center mt-2.5">
            <span className="text-[11px] font-mono uppercase tracking-widest text-gray-400 dark:text-gray-500">
              Elsewhere
            </span>
            {profile.elsewhere.map((l) =>
              l.href.startsWith('/') ? (
                <Link
                  key={l.href}
                  href={l.href}
                  className="text-xs px-2 py-1 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600 hover:text-gray-900 dark:hover:text-white transition-colors"
                >
                  {l.label}
                </Link>
              ) : (
                <a
                  key={l.href}
                  href={l.href}
                  target="_blank"
                  rel="me noopener noreferrer"
                  className="text-xs px-2 py-1 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600 hover:text-gray-900 dark:hover:text-white transition-colors"
                >
                  {l.label} ↗
                </a>
              )
            )}
          </div>
        )}
      </div>

      {/* Pages authored outside the post corpus (talks, standalone essays) */}
      {profile.featured && profile.featured.length > 0 && (
        <section className="mb-10">
          <div className="flex items-baseline gap-3 mb-4">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Talks &amp; Pages</h2>
            <span className="text-xs text-gray-400 dark:text-gray-500">{profile.featured.length}</span>
          </div>
          <div className="space-y-px">
            {profile.featured.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-start gap-3 py-2.5 min-h-[44px] border-b border-gray-50 dark:border-gray-800/60 last:border-b-0 hover:bg-gray-50 dark:hover:bg-gray-900/40 -mx-2 px-2 rounded transition-colors"
              >
                {item.date && (
                  <span className="text-xs text-gray-400 dark:text-gray-500 w-20 flex-shrink-0 tabular-nums pt-0.5">
                    {new Date(item.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short' })}
                  </span>
                )}
                {item.tag && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded font-medium flex-shrink-0 mt-0.5 bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300">
                    {item.tag}
                  </span>
                )}
                <span className="text-sm text-gray-800 dark:text-gray-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-snug flex-1 min-w-0">
                  {item.label}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Start here — texts to read first */}
      {startHere.length > 0 && (
        <section className="mb-10">
          <div className="flex items-baseline gap-3 mb-4">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Start here</h2>
          </div>
          <div className="border-t border-gray-900 dark:border-gray-200">
            {startHere.map((post) => (
              <Link
                key={post.slug}
                href={`/post/${post.slug}`}
                className="group flex items-baseline gap-3 py-3 min-h-[44px] border-b border-gray-200 dark:border-gray-700"
              >
                <span className="text-xs text-gray-400 dark:text-gray-500 w-12 flex-shrink-0 tabular-nums">{yearOf(post) ?? ''}</span>
                <span className="font-serif text-[1.125rem] leading-snug text-gray-900 dark:text-gray-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  {post.title}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Verbatim passages about this author by another */}
      {onThem.length > 0 && (
        <section className="mb-10">
          <div className="flex items-baseline gap-3 mb-4">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">{profile.onThem!.heading}</h2>
          </div>
          <div className="border-t border-gray-900 dark:border-gray-200">
            {onThem.map((q) => (
              <figure key={q.slug} className="py-4 border-b border-gray-200 dark:border-gray-700">
                <blockquote className="font-serif text-[1.0625rem] leading-[1.5] text-gray-800 dark:text-gray-200">
                  &ldquo;{q.text}&rdquo;
                </blockquote>
                <figcaption className="mt-1.5 text-sm text-gray-500 dark:text-gray-400">
                  <Link href={`/post/${q.slug}?q=${encodeURIComponent(q.text.split(/\s+/).slice(0, 8).join(' '))}`} className="underline underline-offset-2 hover:text-gray-900 dark:hover:text-white">
                    {q.post.title}
                  </Link>
                  {yearOf(q.post) ? ` (${yearOf(q.post)})` : ''}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Books (facts: title and year) */}
      {profile.books && profile.books.length > 0 && (
        <section className="mb-10">
          <div className="flex items-baseline gap-3 mb-4">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">Books</h2>
            <span className="text-xs text-gray-400 dark:text-gray-500">{profile.books.length}</span>
          </div>
          <ul>
            {profile.books.map((b) => (
              <li key={b.title} className="flex items-start gap-3 py-2.5 border-b border-gray-100 dark:border-gray-800/60 last:border-b-0">
                <span className="text-xs text-gray-400 dark:text-gray-500 w-20 flex-shrink-0 tabular-nums pt-0.5">{b.year}</span>
                <span className="text-sm text-gray-800 dark:text-gray-200 italic leading-snug">{b.title}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Posts grouped by source */}
      {bySource.map(([source, sourcePosts]) => (
        <section key={source} className="mb-10">
          <div className="flex items-baseline gap-3 mb-4">
            <h2 className="text-base font-semibold text-gray-900 dark:text-white">
              {SOURCE_LABELS[source]}
            </h2>
            {SOURCE_PEN_NAME[source] && (
              <span className="text-xs text-gray-400 dark:text-gray-500 italic">{SOURCE_PEN_NAME[source]}</span>
            )}
            <span className="text-xs text-gray-400 dark:text-gray-500">{sourcePosts.length}</span>
          </div>
          {source === 'chronicle' ? (
            // All the Chronicles, a year at a time (owner direction,
            // 2026-12-03) — 864 titles in one list was unreadable.
            <div>
              {[...new Set(sourcePosts.map((p) => yearOf(p)))].map((year, i) => {
                const inYear = sourcePosts.filter((p) => yearOf(p) === year);
                return (
                  <details key={String(year)} open={i === 0} className="border-b border-gray-100 dark:border-gray-800/60">
                    <summary className="cursor-pointer py-2.5 min-h-[44px] flex items-baseline gap-3 text-sm text-gray-900 dark:text-gray-100">
                      <span className="font-semibold tabular-nums">{year ?? 'Undated'}</span>
                      <span className="text-xs text-gray-400 dark:text-gray-500">{inYear.length}</span>
                    </summary>
                    <div className="pb-3">
                      {inYear.map((post) => (
                        <Link
                          key={post.slug}
                          href={`/post/${post.slug}`}
                          className="group flex items-start gap-3 py-2 min-h-[44px] hover:bg-gray-50 dark:hover:bg-gray-900/40 -mx-2 px-2 rounded transition-colors"
                        >
                          <span className="text-xs text-gray-400 dark:text-gray-500 w-20 flex-shrink-0 tabular-nums pt-0.5">
                            {parsePostDate(post.date)?.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) ?? ''}
                          </span>
                          <span className="text-sm text-gray-800 dark:text-gray-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-snug flex-1 min-w-0">
                            {post.title}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </details>
                );
              })}
            </div>
          ) : (
          <div className="space-y-px">
            {sourcePosts.slice(0, 100).map((post) => (
              <Link
                key={post.slug}
                href={`/post/${post.slug}`}
                className="group flex items-start gap-3 py-2.5 min-h-[44px] border-b border-gray-50 dark:border-gray-800/60 last:border-b-0 hover:bg-gray-50 dark:hover:bg-gray-900/40 -mx-2 px-2 rounded transition-colors"
              >
                {parsePostDate(post.date) && (
                  <span className="text-xs text-gray-400 dark:text-gray-500 w-20 flex-shrink-0 tabular-nums pt-0.5">
                    {parsePostDate(post.date)!.toLocaleDateString('en-US', { year: 'numeric', month: 'short' })}
                  </span>
                )}
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium flex-shrink-0 mt-0.5 ${SOURCE_COLORS[post.source]}`}>
                  {SOURCE_LABELS[post.source]}
                </span>
                <span className="text-sm text-gray-800 dark:text-gray-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-snug flex-1 min-w-0">
                  {post.title}
                </span>
              </Link>
            ))}
            {sourcePosts.length > 100 && (
              <Link
                href={`/browse/${source === 'reddit' || source === 'twitter' ? 'threads' : source}`}
                className="block pt-3 text-xs text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400 transition-colors"
              >
                + {sourcePosts.length - 100} more — browse all →
              </Link>
            )}
          </div>
          )}
        </section>
      ))}
    </main>
  );
}
