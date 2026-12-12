import Link from 'next/link';
import { notFound } from 'next/navigation';
import { selection, readings } from '@/lib/source-readings';
import { passageHref } from '@/lib/source-readings';
type Props = { params: Promise<{ subject: string }> };
export function generateStaticParams() {
  return readings.map((r) => ({ subject: r.id }));
}
export async function generateMetadata({ params }: Props) {
  const r = selection((await params).subject);
  return r
    ? {
        title: r.title,
        description: r.quotes[0].text.slice(0, 160),
        alternates: { canonical: `https://center.study/generative-anthropology/${r.id}` },
      }
    : {};
}
export default async function Reading({ params }: Props) {
  const r = selection((await params).subject);
  if (!r) notFound();
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: r.title,
    hasPart: r.quotes.map((p) => ({
      '@type': 'Quotation',
      text: p.text,
      isPartOf: { '@type': 'CreativeWork', name: p.title, url: `https://center.study/post/${p.slug}` },
    })),
  };
  return (
    <main className="w-full max-w-3xl mx-auto px-5 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
      />
      <Link prefetch={false} className="text-sm underline" href="/generative-anthropology">
        ← Generative Anthropology
      </Link>
      <h1 className="font-serif text-4xl font-semibold mt-6 mb-4">{r.title}</h1>
      <p className="text-[var(--ink-2)]">
        {r.quotes.length} verbatim passages · Select a title to read the source.
      </p>
      <ol className="border-l border-[var(--hairline)] my-8 ml-1">
        {r.quotes.map((p) => (
          <li key={p.slug} className="relative pl-6 pb-10 last:pb-0">
            <span className="absolute top-1.5 -left-[5px] w-[9px] h-[9px] rounded-full bg-[var(--accent)]" />
            <div className="text-sm text-[var(--ink-2)]">
              {p.date || 'Undated'} {p.author}
            </div>
            <blockquote className="font-serif leading-relaxed my-2 text-xl">{p.text}</blockquote>
            <a href={passageHref(p.slug, p.text)} className="text-[var(--accent)] underline">
              {p.title} ↗
            </a>
          </li>
        ))}
      </ol>
      <nav className="flex gap-4 flex-wrap border-t border-[var(--hairline)] pt-5">
        Related concepts{' '}
        {r.concepts.map((id) => (
          <a key={id} className="underline" href={`/concepts/${id}`}>
            {id.replaceAll('-', ' ')}
          </a>
        ))}
      </nav>
    </main>
  );
}
