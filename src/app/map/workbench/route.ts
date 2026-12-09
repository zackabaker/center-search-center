import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { isOwner } from '@/lib/analytics-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const headers = {
  'Cache-Control': 'private, no-store',
  'Vary': 'Cookie',
  'X-Robots-Tag': 'noindex, nofollow',
};

export async function GET(request: Request) {
  // Route handlers run independently of the owner check in the /map layout.
  if (process.env.NODE_ENV === 'production' && !isOwner(request)) {
    return new Response(null, { status: 404, headers });
  }

  const html = await readFile(join(process.cwd(), 'research/scholar-workbench/release/workbench.html'), 'utf8');
  return new Response(html, { headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8' } });
}
