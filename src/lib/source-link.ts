// Keep private question text and unlisted URLs out of essay URLs and referrers.
export function rememberOrigin(slug:string) {
  try {
    sessionStorage.setItem('study-return',JSON.stringify({slug,url:location.pathname+location.search+location.hash,y:scrollY}));
  } catch {}
}
export function readOrigin() {
  try {
    const r=JSON.parse(sessionStorage.getItem('study-return')||'null');
    if (r && location.pathname==='/post/'+r.slug && /^\/(?:concepts|guide|ask|oracle|past-questions|search|begin|passage|my-study)(?:[/?#]|$)/.test(r.url)
        && new URL(r.url,location.href).origin===location.origin) return r as {slug:string;url:string;y:number};
  } catch {}
}
export function citationTarget(href:string) {
  if (!/^\/post\/[a-z0-9_-]+(?:[?#]|$)/i.test(href)) return;
  const u = new URL(href,'https://center.study');
  const anchor = u.hash.slice(1) || u.searchParams.get('hl');
  const text=u.searchParams.get('q') || '';
  if (anchor && !/^p-[1-9]\d*$/.test(anchor) || !anchor && !text) return;
  return {slug:u.pathname.slice(6),anchor,text};
}
