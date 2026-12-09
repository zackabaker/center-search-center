import { open } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { isOwner } from '@/lib/analytics-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const headers = {
    'Cache-Control': 'private, no-store',
    'Vary': 'Cookie',
    'X-Robots-Tag': 'noindex, nofollow',
  };
  if (process.env.NODE_ENV === 'production' && !isOwner(request)) {
    return new Response(null, { status: 404, headers });
  }
  const file = await open(join(process.cwd(), 'research/corpus-orbit/release/corpus-in-motion.html'));
  const stream = Readable.toWeb(file.createReadStream()) as ReadableStream<Uint8Array>;
  return new Response(stream, {
    headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8' },
  });
}
