'use client';

import SharePassage from './reader/SharePassage';
import QuoteShare from './QuoteShare';
import { logAction } from '@/lib/log-action';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { rememberOrigin } from '@/lib/source-link';
import { passageHref, rememberPassage, saveIdiom, isSaved } from '@/lib/idioms';
import { decodePins, keyOf, locate, exactMatch, type Location, type Reading } from '@/lib/passage-context';
import type { Passage } from '@/lib/search-guide';
import { highlight, RESULT_ROW, RESULT_TEXT, RESULT_TITLE, ResultOpen } from './SearchResultRow';

const Reader = createContext<(p: Passage) => void>(() => {});
export const usePreview = () => useContext(Reader);
const Pins = createContext<{ count: number; show: () => void } | null>(null);
export function PinnedButton() {
  const pins = useContext(Pins);
  return pins?.count ? <button type="button" onClick={pins.show}
    className="sm:hidden min-h-11 px-2 text-sm font-medium underline underline-offset-4">
    Pinned ({pins.count})
  </button> : null;
}

const storage = 'cs:passages:1';
const action = 'inline-flex items-center justify-center min-h-11 text-sm font-medium underline underline-offset-4';
const primary = 'min-h-11 px-4 bg-[var(--foreground)] text-[var(--background)] rounded-lg text-sm font-semibold disabled:opacity-50';

function Context({ target, pins, toggle, compare }: {
  target: Passage | Location; pins: Location[]; toggle: (p: Location) => void; compare: boolean;
}) {
  const root=useRef<HTMLElement>(null);
  const [original,setOriginal]=useState<string>();
  const [reading, setReading] = useState<Reading | null | undefined>();
  const [expanded, setExpanded] = useState(!compare);
  const [shareQuote,setShareQuote]=useState<import('@/lib/shared-passage').Citation>();
  const [saved,setSaved]=useState(false);
  const [error,setError]=useState(false);
  const focus = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const ctl = new AbortController();
    fetch('/api/corpus/' + encodeURIComponent(target.slug), { signal: ctl.signal })
      .then(r => { if (!r.ok) throw Error(); return r.json(); })
      .then(post => { if (!ctl.signal.aborted) { const result=locate(post,target);
        setOriginal(post.content);
        setReading(result);
        setSaved(!!result && isSaved(result.slug,exactMatch(result.text,target)||result.text)); } })
      .catch(() => { if (!ctl.signal.aborted) setReading(null); });
    return () => ctl.abort();
  }, [target]);
  useEffect(() => {
    if (reading && !compare && focus.current) {
      const p = focus.current;
      const scroller = p.closest('[data-reader-scroll]');
      if (scroller) scroller.scrollTop = p.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 108;
    }
  }, [reading, compare,target]);
  if (reading === undefined) return <p role="status" className="p-5">Loading passage…</p>;
  if (!reading) return <div className="p-5">
    <p>We couldn’t locate this passage.</p>
    <Link className={action} href={passageHref(target.slug, null, 'text' in target ? target.text : '')}>Open text →</Link>
    {'paragraph' in target && <button className={action + ' ml-5'} onClick={() => toggle(target)}>Remove</button>}
  </div>;
  const { title, author, slug, paragraph, before, text, after } = reading;
  const pinned = pins.some(p => keyOf(p) === keyOf(reading));
  const match=exactMatch(text,target);
  const quote = match || text;
  const at = match ? text.indexOf(match) : -1;
  function save() {
    saveIdiom({slug, title, source:reading?.source||author, text:quote, anchor:'p-'+paragraph});
    const ok=isSaved(slug,quote);
    setSaved(ok); setError(!ok);
  }
  const full = !pinned && pins.length >= 3;
  return <article ref={root} className="min-w-0 px-5 py-5 sm:px-7 [overflow-wrap:anywhere]">
    {shareQuote && <SharePassage content={original} citation={shareQuote} close={()=>setShareQuote(undefined)}/>}
    <QuoteShare original={original} root={root} title={title} author={author} date={reading.date??null} slug={slug} source={reading.source||author} url={'https://center.study/post/'+slug}/>
    <div className="text-xs mb-2 opacity-75">{author} · ¶ {paragraph}</div>
    <h3 className="font-serif text-2xl leading-tight mb-3">{title}</h3>
    {(before || after) && <button className={action} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      {expanded ? 'Hide context' : 'Show context'}
    </button>}
    <div className="font-serif text-[17px] leading-relaxed space-y-4">
      {expanded && before && <p data-anchor={'p-'+reading.beforeIndex} className="opacity-65">{before}</p>}
      <p data-anchor={'p-'+paragraph} ref={focus} className="original-quote">{at>=0 ? <>{text.slice(0,at)}<mark>{quote}</mark>{text.slice(at+quote.length)}</> : highlight(text, 'query' in target ? target.query || '' : '', { prefix: true })}</p>
      {expanded && after && <p data-anchor={'p-'+reading.afterIndex} className="opacity-65">{after}</p>}
    </div>
    <div className="sticky bottom-0 flex flex-wrap gap-x-2 items-center justify-between py-2 mt-3 bg-[var(--background)] border-t border-[var(--hairline)]">
      <button type="button" className={primary} disabled={saved} onClick={save}>{saved?'Saved ✓':<>Save<span className="hidden sm:inline"> passage</span></>}</button>
      <button className={action} onClick={()=>setShareQuote({slug,title,author,text:quote,source:reading.source||author,date:reading.date??null,anchor:'p-'+paragraph})}>{match?'Share quote':'Share'}</button>
      {error && <span role="status">Couldn’t save the passage.</span>}
      <button className={action} disabled={full} onClick={() => toggle(reading)}>
        {pinned ? 'Unpin' : full ? '3 pinned' : 'Pin'}
      </button>
      <Link href={'/post/' + slug + '?from=source#p-' + paragraph} prefetch={false} className={action}
        onClick={() => { rememberOrigin(slug); rememberPassage(slug, quote); }}><span className="hidden sm:inline">Full&nbsp;</span>Essay →</Link>
    </div>
  </article>;
}

export function PassageProvider({ children }: { children: ReactNode }) {
  const [pins, setPins] = useState<Location[]>([]);
  const [panel, setPanel] = useState<Passage | 'compare' | null>(null);
  const [selected, setSelected] = useState(0);
  const [share, setShare] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const touch=useRef<number|null>(null);
  const open = panel !== null;
  useEffect(() => {
    if (panel) logAction(panel === 'compare' ? 'compare' : 'preview');
  }, [panel]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const url = new URL(window.location.href);
      const shared = decodePins(url.searchParams.get('passages'));
      if (url.pathname === '/search' && shared.length) {
        setPins(shared);
        setPanel('compare');
      } else {
        try { setPins(decodePins(sessionStorage.getItem(storage))); } catch {}
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    if (!open) return;
    const el = dialog.current!;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    el.showModal();
    return () => { el.close(); document.body.style.overflow = previous; };
  }, [open]);

  function close() {
    setPanel(null);
    setShare('');
    const url = new URL(window.location.href);
    if (url.searchParams.has('passages')) {
      url.searchParams.delete('passages');
      window.history.replaceState(null, '', url);
    }
  }
  function toggle({ slug, paragraph, offset }: Location) {
    const p = { slug, paragraph, offset };
    const left = pins.filter(x => keyOf(x) !== keyOf(p));
    const next = left.length === pins.length ? [...left, p].slice(0, 3) : left;
    if (next.length > pins.length) logAction('pin');
    setPins(next);
    setSelected(Math.max(0, next.length - 1));
    setShare('');
    try { sessionStorage.setItem(storage, next.map(keyOf).join(',')); } catch {}
    if (!next.length && panel === 'compare') close();
  }
  async function copy() {
    const url = new URL('/search', window.location.origin);
    url.searchParams.set('passages', pins.map(keyOf).join(','));
    try { await navigator.clipboard.writeText(url.href); setShare('Copied'); logAction('copy-pins'); }
    catch { setShare(url.href); }
  }
  const compare = panel === 'compare';
  return <Reader.Provider value={setPanel}>
    <Pins.Provider value={{ count: pins.length, show: () => setPanel('compare') }}>{children}</Pins.Provider>
    {pins.length > 0 && !open && <button className={primary + ' hidden sm:block fixed bottom-5 right-4 z-30 shadow-md'}
      onClick={() => setPanel('compare')}>Pinned ({pins.length})</button>}
    {panel && createPortal(
      <dialog data-source={compare?undefined:""} ref={dialog} aria-labelledby="reading-title" onCancel={e => { if(e.target===e.currentTarget){ e.preventDefault(); close(); } }}
        onClick={e => { if (e.target === e.currentTarget) close(); }}
        className={'fixed inset-0 m-0 mt-auto sm:ml-auto w-full max-w-none h-[86dvh] sm:h-dvh max-h-none rounded-t-2xl sm:rounded-none bg-[var(--background)] text-[var(--foreground)] backdrop:bg-black/40 overflow-hidden ' + (compare ? 'sm:max-w-6xl' : 'sm:max-w-xl')}>
        <div className="flex h-full flex-col">
          <header onTouchStart={e=>{touch.current=e.touches[0].clientY;}}
            onTouchEnd={e=>{if(touch.current!==null && e.changedTouches[0].clientY-touch.current>60) close(); touch.current=null;}}
            className="relative touch-none flex items-center justify-between gap-2 px-4 py-2 border-b border-[var(--hairline)]">
            <span aria-hidden className="sm:hidden absolute top-1 left-1/2 -translate-x-1/2 h-1 w-10 rounded-full bg-[var(--hairline)]" />
            <h2 id="reading-title" className="font-semibold">{compare ? 'Pinned passages' : 'In context'}</h2>
            {compare ? <button className={action} onClick={copy}>{share === 'Copied' ? 'Copied' : 'Copy link'}</button>
              : pins.length > 0 && <button className={action} onClick={() => setPanel('compare')}>Compare ({pins.length})</button>}
            <button className="min-h-11 min-w-11 text-2xl" aria-label="Close preview" onClick={close}>×</button>
          </header>
          {share.startsWith('http') && <input aria-label="Share link" className="m-3 p-2 border" readOnly value={share} onFocus={e => e.target.select()} />}
          {compare && pins.length > 1 && <div className="md:hidden flex border-b border-[var(--hairline)]">
            {pins.map((p,i) => <button key={keyOf(p)} className="flex-1 text-sm min-h-11 aria-pressed:font-semibold aria-pressed:border-b-2"
              aria-pressed={selected === i} onClick={() => setSelected(i)}>Passage {i+1}</button>)}
          </div>}
          <div data-reader-scroll key={compare ? 'pins' + selected : 'one'} className={'flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)] ' +
            (compare ? 'grid items-start divide-y md:divide-y-0 md:divide-x md:grid-flow-col md:auto-cols-fr divide-[var(--hairline)]' : '')}>
            {compare ? pins.map((p,i) => <div key={keyOf(p)} className={i === selected ? 'min-w-0' : 'hidden md:block min-w-0'}>
              <Context target={p} pins={pins} toggle={toggle} compare />
            </div>)
              : <Context target={panel} pins={pins} toggle={toggle} compare={false} />}
          </div>
        </div>
      </dialog>, document.body)}
  </Reader.Provider>;
}

export function SearchHit({ href, children, ...passage }: Passage & { href: string; children: ReactNode }) {
  const preview = usePreview();
  return <article data-search-result="" className={RESULT_ROW}>
    {children}
    <Link href={href} prefetch={false} className={'block ' + RESULT_TITLE}>{highlight(passage.title, passage.query || '')}</Link>
    <div className="relative">
      <button type="button" className="block w-full text-left" onClick={() => preview(passage)}>
        <span className={'block ' + RESULT_TEXT}>{highlight(passage.text, passage.query || '', { prefix: !!passage.anchor })}</span>
        <span className={action}>Read in context</span>
      </button>
      <Link className="absolute right-0 bottom-0 min-h-11 flex items-center" href={href} prefetch={false}><ResultOpen label="Open text" /></Link>
    </div>
  </article>;
}
