import { open, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import { isOwner } from '@/lib/analytics-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const htmlPath = join(process.cwd(), 'research/scholar-workbench/release/workbench.html');
const compress = promisify(gzip);
let compressedEdition: Promise<Buffer> | undefined;

const headers = {
  'Cache-Control': 'private, no-store',
  'Vary': 'Cookie, Accept-Encoding',
  'X-Robots-Tag': 'noindex, nofollow',
};
const htmlHeaders = { ...headers, 'Content-Type': 'text/html; charset=utf-8' };

function encodingFor(value: string | null) {
  const quality = new Map<string, number>();
  for (const entry of (value ?? '').toLowerCase().split(',')) {
    const match = /^\s*(gzip|identity|\*)\s*(?:;\s*q\s*=\s*(0(?:\.\d{0,3})?|1(?:\.0{0,3})?))?\s*$/.exec(entry);
    if (match) quality.set(match[1], Number(match[2] ?? 1));
  }
  const gzipQuality = quality.get('gzip') ?? quality.get('*') ?? 0;
  const identityQuality = quality.get('identity');
  if (gzipQuality > 0 && gzipQuality >= (identityQuality ?? 0)) return 'gzip';
  if ((identityQuality ?? (quality.get('*') === 0 ? 0 : 1)) > 0) return 'identity';
  return null;
}

function gzipEdition() {
  const load = () => readFile(htmlPath).then(bytes => compress(bytes));
  if (process.env.NODE_ENV !== 'production') return load();
  // The bundled edition is immutable for this deployment. Share concurrent
  // compression work and allow the next request to retry after a read failure.
  return compressedEdition ??= load().catch(error => {
    compressedEdition = undefined;
    throw error;
  });
}

export async function GET(request: Request) {
  // Route handlers run independently of the owner check in the /map layout.
  if (process.env.NODE_ENV === 'production' && !isOwner(request)) {
    return new Response(null, { status: 404, headers });
  }

  const encoding = encodingFor(request.headers.get('accept-encoding'));
  if (!encoding) return new Response(null, { status: 406, headers });
  if (encoding === 'gzip') {
    const compressed = await gzipEdition();
    return new Response(new Uint8Array(compressed), {
      headers: { ...htmlHeaders, 'Content-Encoding': 'gzip' },
    });
  }

  const file = await open(htmlPath);
  const stream = Readable.toWeb(file.createReadStream()) as ReadableStream<Uint8Array>;
  return new Response(stream, { headers: htmlHeaders });
}
