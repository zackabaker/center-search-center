import Link from 'next/link';
import { threads } from '@/lib/threads';
import { passageHref } from '@/lib/archive-map';
export default function TextConnections({ slug }: { slug: string }) {
  const { byId, byText, citations, posts } = threads();
  const ids = [...(byText.get(slug) ?? [])];
  const links = citations.filter((l) => l.from === slug || l.to === slug);
  if (!ids.length && !links.length) return null;
  return (
    <section className="border-t border-[var(--hairline)] mt-10 pt-5 text-sm">
      <h2 className="font-serif text-2xl mb-3">
        <Link prefetch={false} href="/corpus">In the corpus →</Link>
      </h2>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {ids.map((id) => (
          <a key={id} className="text-[var(--accent)] underline" href={`/corpus/${id}`}>
            {byId.get(id)!.name}
          </a>
        ))}
      </div>
      {links.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer">References to and from this text ({links.length})</summary>
          {links.map((l, i) => (
            <div key={i} className="mt-4">
              <a className="underline" href={passageHref(l.from, l.sentence)}>
                {posts.get(l.from)?.title}
              </a>{' '}
              {l.kind}{' '}
              <a className="underline" href={`/post/${l.to}`}>
                {posts.get(l.to)?.title}
              </a>
              <blockquote className="font-serif text-lg mt-1">{l.sentence}</blockquote>
            </div>
          ))}
        </details>
      )}
    </section>
  );
}
