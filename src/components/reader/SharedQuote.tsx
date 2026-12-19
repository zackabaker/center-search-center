'use client';
import Link from 'next/link';
import {useEffect,useState,useSyncExternalStore} from 'react';
import {saveIdiom,isSaved,rememberPassage,IDIOMS_EVENT} from '@/lib/idioms';
import {logAction} from '@/lib/log-action';
import type {Citation} from '@/lib/shared-passage';
import SharePassage from './SharePassage';
import {PassageProvider,usePreview} from '../PassageReader';
function subscribe(cb:()=>void){
  const events=[IDIOMS_EVENT,IDIOMS_EVENT+'-applied','storage'];
  events.forEach(x=>window.addEventListener(x,cb));
  return ()=>events.forEach(x=>window.removeEventListener(x,cb));
}
type Props={citation:Citation;path:string};
export default function SharedQuote(props:Props){return <PassageProvider><Quote {...props}/></PassageProvider>}
function Quote({citation:c,path}:Props){
  const preview=usePreview();
  const saved=useSyncExternalStore(subscribe,()=>isSaved(c.slug,c.text),()=>false);
  const [sharing,setSharing]=useState(false);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    if(location.hash==='#preview')return;
    if(document.referrer && new URL(document.referrer).origin===location.origin && document.referrer.includes('/passage/'+c.slug+'/'))return;
    const gestures=['pointerdown','keydown','touchstart','wheel'];
    const cleanup=()=>gestures.forEach(x=>window.removeEventListener(x,opened,true));
    function opened(e:Event){
      if(!e.isTrusted||document.hidden||navigator.webdriver)return;
      cleanup();logAction('quote-open');
    }
    gestures.forEach(x=>window.addEventListener(x,opened,{capture:true,passive:true}));
    return cleanup;
  },[path,c.slug]);
  return <main className="edition-page max-w-2xl">
    <h1 className="edition-label">Shared passage</h1>
    <blockquote className="font-serif text-2xl sm:text-3xl leading-snug my-8 [overflow-wrap:anywhere]">“{c.text}”</blockquote>
    <p className="edition-muted">{c.author} · ¶ {c.anchor.slice(2)}</p>
    <Link className="edition-link text-xl font-serif" href={'/post/'+c.slug+'#'+c.anchor} onClick={()=>rememberPassage(c.slug,c.text)}>{c.title} →</Link>
    <div className="mt-8 border-t border-[var(--hairline)] pt-5 flex items-center flex-wrap gap-x-6 gap-y-2 text-sm">
      {saved?<Link href="/my-study?tab=passages" className="edition-link py-3">Saved to My Study ✓</Link>:
        <button className="bg-[var(--accent)] text-[var(--background)] px-4 min-h-11 rounded-md" onClick={()=>{
          saveIdiom({slug:c.slug,title:c.title,source:c.source,text:c.text,anchor:c.anchor});
          if(!isSaved(c.slug,c.text))setFailed(true);
          else if(location.hash!=='#preview')logAction('quote-save');
        }}>Save to My Study</button>}
      <button className="edition-link min-h-11" onClick={()=>preview(c)}>Read in context</button>
      <button className="edition-link min-h-11" onClick={()=>setSharing(true)}>Share</button>
    </div>
    {failed&&!saved&&<p role="status">Couldn’t save yet. Check storage or try again.</p>}
    {sharing&&<SharePassage citation={c} close={()=>setSharing(false)} linkPath={path}/>}
  </main>;
}
