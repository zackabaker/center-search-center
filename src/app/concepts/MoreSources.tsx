import Link from 'next/link';
import type { getConceptArticle } from '@/lib/concept-article';
import { atlasPassages } from '@/lib/concept-atlas';
import { parsePostDate, postTime } from '@/lib/dates';
import ConceptPassage from './ConceptPassage';

type Article = NonNullable<ReturnType<typeof getConceptArticle>>;
const summary = 'cursor-pointer py-3 text-sm font-medium text-[var(--accent)] hover:underline';

function ReadingLinks({ links }: { links: Article['readings'] }) {
  return <ul>
    {links.map(x => <li key={x.slug}>
      <Link className="inline-block py-2 font-serif text-lg text-[var(--accent)] hover:underline"
        href={'/post/' + x.slug} prefetch={false}>{x.title} →</Link>
    </li>)}
  </ul>;
}

// Preserve the longer reference collections without requiring several screens
// of quotations before readers can choose their next text.
export default function MoreSources({ article }: { article: Article }) {
  const { slug, essential, passages, readings, aliases } = article;
  const other = readings.filter(x => !essential.some(r => r.slug === x.slug));
  // A related definition can also be one of the old usage examples.
  // Keep it once, alongside the term the reader would look it up under.
  const aliasQuotes = new Set(aliases.flatMap(x => [x.definition, ...x.passages].map(p => p.text)));
  const extras = passages.filter(p => !aliasQuotes.has(p.text));
  const atlas = [...atlasPassages(slug)].sort((a, b) =>
    (postTime(a.date) ?? Infinity) - (postTime(b.date) ?? Infinity));
  return (
    <div className="divide-y divide-[var(--hairline)] border-t border-[var(--hairline)]">
      {(extras.length > 0 || other.length > 0) && <details>
        <summary className={summary}>More from the archive</summary>
        {extras.map(p => <ConceptPassage key={p.url + p.text} passage={p} />)}
        <ReadingLinks links={other} />
      </details>}
      {aliases.map(x => (
        <details key={x.slug} id={'term-' + x.slug} className="scroll-mt-20">
          <summary className={summary}>{x.term === article.term ? 'Another perspective on ' + x.term : x.term}</summary>
          <ConceptPassage passage={x.definition} />
          {x.passages.map(p => <ConceptPassage key={p.url + p.text} passage={p} />)}
          <ReadingLinks links={x.readings} />
        </details>
      ))}
      {atlas.length > 1 && (
        <details>
          <summary className={summary}>Related texts by year</summary>
          <ul>
            {atlas.map(x => <li key={x.slug} className="flex items-baseline gap-4 py-2">
              <span className="text-sm tabular-nums text-[var(--ink-2)]">{parsePostDate(x.date)?.getFullYear() ?? '—'}</span>
              <Link href={'/post/' + x.slug} prefetch={false} className="font-serif text-lg text-[var(--accent)] hover:underline">{x.title} →</Link>
            </li>)}
          </ul>
        </details>
      )}
    </div>
  );
}
