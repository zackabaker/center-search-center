// Anthropoetics left UCLA in late 2026: anthropoetics.ucla.edu no longer
// resolves, and the journal and the Chronicles of Love and Resentment are at
// anthropoetics.org. Old addresses are kept as written inside archived texts;
// links to them are pointed at the new site when the page is built.
//
//   /views/vwN/            → /chronicles/chronicleN/
//   /views/  (the index)   → /chronicles-home/
//   /apVVII/<article>/     → /journal/ap-vol-V/apVVII/<article>/
//   anything else          → the same path on anthropoetics.org
// Every mapped address in the archive was checked to load on 2026-12-03.

const OLD = /^https?:\/\/(?:www\.)?anthropoetics\.ucla\.edu/i;
const NEW = 'https://anthropoetics.org';

export function modernizeAnthropoeticsUrl(url: string): string;
export function modernizeAnthropoeticsUrl(url: string | undefined): string | undefined;
export function modernizeAnthropoeticsUrl(url: string | undefined): string | undefined {
  if (!url || !OLD.test(url)) return url;
  const p = url.replace(OLD, '');
  const vw = /^\/views\/vw(\d+)/i.exec(p);
  if (vw) return `${NEW}/chronicles/chronicle${Number(vw[1])}/`;
  if (/^\/(?:category\/)?views\/?$/i.test(p)) return `${NEW}/chronicles-home/`;
  const ap = /^\/(?:category\/)?ap(\d\d)(\d\d)\/?(.*)$/i.exec(p);
  if (ap) {
    const rest = ap[3].replace(/(^|\/)index\.html?$/i, '$1').replace(/\.html?$/i, '/');
    return `${NEW}/journal/ap-vol-${Number(ap[1])}/ap${ap[1]}${ap[2]}/${rest}`;
  }
  return p === '' || p === '/' ? `${NEW}/` : `${NEW}${p}`;
}
