import { conceptParams } from '@/data/guide/concept-directory';
import { getConceptArticle } from '@/lib/concept-article';
import { renderOgCard, OG_SIZE } from '@/lib/og-card';

export const alt = 'Center Study concept';
export const size = OG_SIZE;
export const contentType = 'image/png';

export function generateStaticParams() {
  return conceptParams();
}

// Share card per concept: the verbatim defining quote is the image —
// quote-first even in the OG layer.
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = getConceptArticle(slug);
  const title = article?.term ?? 'Center Study';
  const source = article?.definition;
  const raw = source?.text.replace(/\s+/g, ' ') ?? '';
  const quote = raw.length > 240 ? raw.slice(0, 240).replace(/\s+\S*$/, '') + '…' : raw;
  const meta = source ? source.author + ' · ' + source.title : undefined;

  return renderOgCard({
    eyebrow: 'Center.Study · Concept',
    title,
    quote: quote || undefined,
    meta,
  });
}
