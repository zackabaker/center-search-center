import { redirect } from 'next/navigation';
import { searchHref } from '@/lib/query-shape';

// Keep the tutor's old bookmarks. In-depth answers now use the same reader,
// citation controls and conversation history as an ordinary search.
export default async function OraclePage({ searchParams }: {
  searchParams: Promise<{ from?: string; ask?: string }>;
}) {
  const { from, ask } = await searchParams;
  if (typeof from === 'string' && /^[a-z0-9-]{2,60}$/.test(from)) redirect('/oracle/a/' + from);
  if (typeof ask === 'string' && ask.trim()) redirect(searchHref(ask.slice(0, 4000), 'answer') + '&depth=full');
  redirect('/ask?depth=full');
}
