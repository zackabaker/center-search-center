// Anthropoetics left UCLA in late 2026: anthropoetics.ucla.edu no longer
// resolves, and the journal and the Chronicles of Love and Resentment are at
// anthropoetics.org. Old addresses are kept as written inside archived texts;
// links to them are pointed at the new site when the page is built.
//
//   /views/vwN/            → /chronicles/chronicleN/
//   /views/  (the index)   → /chronicles-home/
//   /apVVII/<article>/     → /journal/ap-vol-V/apVVII/<article>/
//   /apVVII/ (an issue)    → /category/journal/ap-vol-V/apVVII/
//   old pages with a new home (gaintro) → the same path, as a folder
//   anything else the new site lacks → its home page
// Every mapped address in the archive was checked to load on 2026-12-03.

// Articles the new site re-slugged.
const RENAMED: Record<string, string> = { 'ap0102/bench102': 'ap0102/bench0102' };
// Old pages that have no counterpart on the new site.
const GONE = /^\/(?:apsearch|copyrigh|cl)(?:[/.]|$)/i;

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
    const issue = `ap${ap[1]}${ap[2]}`;
    let rest = ap[3].replace(/(^|\/)index\.html?$/i, '$1').replace(/\.html?$/i, '/').replace(/#.*$/, '');
    if (!rest || rest === '/') return `${NEW}/category/journal/ap-vol-${Number(ap[1])}/${issue}/`;
    const slug = rest.replace(/\/$/, '');
    rest = (RENAMED[`${issue}/${slug}`]?.split('/')[1] ?? slug) + '/';
    return `${NEW}/journal/ap-vol-${Number(ap[1])}/${issue}/${rest}`;
  }
  if (p === '' || p === '/' || p.startsWith('/?') || GONE.test(p)) return `${NEW}/`;
  const page = /^\/([a-z0-9-]+)\.html?$/i.exec(p);
  return page ? `${NEW}/${page[1]}/` : `${NEW}${p}`;
}
