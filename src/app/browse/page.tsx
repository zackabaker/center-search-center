import type { Metadata } from 'next';
import Link from 'next/link';
import { getPublicPosts } from '@/lib/parser';
import { TERM_TO_CONCEPT_SLUG } from '@/lib/cs-terms';
import type { Post } from '@/lib/types';
import { collections, dateSpan, inCollection, mainCollections, publicationOrder, publishedYear, referenceCollections, type Collection } from './catalog';
import styles from './library.module.css';

export const metadata: Metadata = {
  title: 'Library',
  description: 'Explore the Center Study archive of essays, books, lectures and conversations by Adam Katz, with Eric Gans’s Chronicles and the journal Anthropoetics.',
  alternates: { canonical: 'https://center.study/browse' },
};
export const revalidate = 3600;

const topics = [
  'the center', 'resentment', 'deferral', 'sovereignty', 'succession', 'the sacred',
  'scapegoating', 'language', 'AI', 'media', 'money', 'power', 'originary', 'governance', 'technology',
];

const authors = [
  ['katz', 'Adam Katz', 'Also writing as Dennis Bouvard'],
  ['gans', 'Eric Gans', 'Founder of Generative Anthropology'],
  ['baker', 'Zack Baker', 'Introductions and collaborations'],
];

const captions = {
  substack: 'Dennis Bouvard',
  gablog: 'Adam Katz',
  pdf: 'Adam Katz and collaborators',
  threads: 'Reddit and X',
  chronicle: 'Eric Gans',
  ap: 'Journal of Generative Anthropology',
} satisfies Partial<Record<Collection, string>>;

function CollectionRow({ posts, source }: { posts: Post[]; source: keyof typeof captions }) {
  const entries = inCollection(posts, source);
  const latest = entries.map(p => ({ p, time: publicationOrder(p.date) }))
    .filter(item => item.time !== null)
    .sort((a, b) => Number(b.time) - Number(a.time))
    .slice(0, source === 'chronicle' || source === 'ap' ? 2 : 3);
  return (
    <li className={styles.collection}>
      <Link href={`/browse/${source}`} prefetch={false} className={styles.collectionLink}>
        <div>
          <h3>{collections[source].title}</h3>
          <p>{[captions[source], dateSpan(entries)].filter(Boolean).join(' · ')}</p>
        </div>
        <span>{entries.length.toLocaleString('en-US')} <span className="sr-only">texts</span></span>
        <span aria-hidden="true">→</span>
      </Link>
      {latest.length > 0 && (
        <details className={styles.recent}>
          <summary>Recent titles<span className="sr-only"> from {collections[source].title}</span></summary>
          {latest.map(({ p }) => (
            <Link key={p.slug} href={`/post/${p.slug}`} prefetch={false}>
              <span>{p.title}</span><small>{publishedYear(p.date)}</small>
            </Link>
          ))}
        </details>
      )}
    </li>
  );
}

export default function BrowsePage() {
  const posts = getPublicPosts();
  const chapters = inCollection(posts, 'book').filter(p => p.slug !== 'anthropomorphics-book');
  const years = posts.map(p => publishedYear(p.date)).filter((y): y is number => y !== null);
  const decades = [...new Set(years.map(y => Math.floor(y / 10) * 10))].sort((a, b) => a - b);

  return (
    <main className="edition-page">
      <header>
        <p className="edition-label">{posts.length.toLocaleString('en-US')} texts · {dateSpan(posts)}</p>
        <h1 className="edition-title">Library</h1>
        <p className="edition-deck">
          The writings of Adam Katz, also known as Dennis Bouvard, alongside Eric Gans’s <em>Chronicles</em>{" "}and the journal <em>Anthropoetics</em>.
        </p>
        <nav aria-label="Find a text" className={styles.tools}>
          <Link href="/browse/all" prefetch={false} className="edition-link gap-1.5">Complete archive <span aria-hidden="true">→</span></Link>
          <Link href="/new" className="edition-link">New arrivals</Link>
          <Link href="/search" className="edition-link">Full-text search</Link>
        </nav>
      </header>

      <div className={styles.index}>
        <div>
          <section>
            <h2 className="edition-section">Essays &amp; conversations</h2>
            <ul className={styles.list}>
              {mainCollections.filter(s => s !== 'book').map(s => <CollectionRow key={s} source={s} posts={posts} />)}
            </ul>
          </section>
          <section>
            <h2 className="edition-section">Reference collections</h2>
            <ul className={styles.list}>
              {referenceCollections.map(s => <CollectionRow key={s} source={s} posts={posts} />)}
            </ul>
          </section>
        </div>

        <div>
          <section>
            <h2 className="edition-section">Books &amp; lectures</h2>
            <div className={styles.list}>
              <div className={styles.book}>
                <Link className={styles.collectionLink} href="/anthropomorphics">
                  <div>
                    <h3><em>Anthropomorphics</em></h3>
                    <p>An Originary Grammar of the Center</p>
                    <p>Dennis Bouvard · 2020</p>
                  </div>
                  <span aria-hidden="true">→</span>
                </Link>
                <div className={styles.bookLinks}>
                  <Link className="edition-link" href="/post/anthropomorphics-book" prefetch={false}>Full text</Link>
                  <Link className="edition-link" href="/browse/book" prefetch={false}>Browse {chapters.length} chapters</Link>
                </div>
              </div>
              <Link className="edition-row" href="/lectures">
                <div><h3>Five lectures</h3><p>Adam Katz introduces the origin of language, imitation, deferral, the center and the sign.</p></div>
              </Link>
              <Link className="edition-row" href="/intro-center-study-zack-baker">
                <div><h3>Introduction to Center Study</h3><p>Zack Baker · Illustrated talk at Avalon</p></div>
              </Link>
            </div>
          </section>

          <section>
            <h2 className="edition-section">Authors</h2>
            <div className={styles.list}>
              {authors.map(([href, name, description]) => (
                <Link className="edition-row" key={href} href={`/author/${href}`}>
                  <div><h3>{name}</h3><p>{description}</p></div>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>

      <section className={styles.browseBy}>
        <h2 className="edition-section">By decade</h2>
        <div className={styles.decades}>
          {decades.map(decade => {
            const dates = years.filter(y => y >= decade && y < decade + 10);
            return (
              <Link key={decade} href={`/browse/all?from=${Math.min(...dates)}&to=${Math.max(...dates)}`} prefetch={false}>
                <span>{decade}s</span>
                <small>{dates.length.toLocaleString('en-US')} texts</small>
              </Link>
            );
          })}
        </div>
      </section>

      <section className={styles.browseBy}>
        <h2 className="edition-section">By subject</h2>
        <div className={styles.topics}>
          {topics.map(topic => {
            const concept = TERM_TO_CONCEPT_SLUG[topic.toLowerCase().replace(/^the /, '')];
            const href = concept ? `/concepts/${concept}` : `/search?q=${encodeURIComponent(topic)}`;
            return <Link key={topic} className="edition-link" prefetch={false} href={href}>{topic}</Link>;
          })}
        </div>
      </section>
      <nav className={styles.tools} aria-label="More library tools">
        <Link href="/topics" className="edition-link">All topics</Link>
        <Link href="/concepts" className="edition-link">Concepts</Link>
        <Link href="/reading-list" className="edition-link">Reading list</Link>
        <Link href="/download" className="edition-link">Download corpus</Link>
      </nav>
    </main>
  );
}
