import { notFound, permanentRedirect } from 'next/navigation';
import { GLOSSARY } from '@/data/guide/glossary';

export default async function LegacyTerm({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const entry = GLOSSARY.find(e => e.slug === slug);
  if (!entry) notFound();
  permanentRedirect(`/concepts/${entry.concept || slug}`);
}
