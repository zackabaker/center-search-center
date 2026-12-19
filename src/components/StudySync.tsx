'use client';
import {useEffect,useState} from 'react';
import { archiveScope, IDIOMS_EVENT } from '@/lib/idioms';
import { enableSync, enabledScope, studyChange, studyEvent, synchronize } from '@/lib/study-sync';

const statusEvent='study-status';
let status='';
export default function StudySync(){
  useEffect(()=>{
    let timer:ReturnType<typeof setTimeout>;
    let running=false,dirty=false,stopped=false,active='';
    const announce=(s:string)=>{status=s;window.dispatchEvent(new Event(statusEvent))};
    async function run(){
      const scope=enabledScope();
      if(!scope||stopped)return;
      if(running){dirty=true;return}
      running=true;
      try{
        await synchronize(scope);
        if(scope===enabledScope())announce('Synced');
      }catch{announce('Changes are on this device. Retry sync.')}
      finally{running=false;if(dirty&&!stopped){dirty=false;schedule()}}
    }
    function schedule(){clearTimeout(timer);if(enabledScope()){announce('Sync pending');timer=setTimeout(run,800)}}
    function refresh(){
      if(active===enabledScope())return;
      active=enabledScope();
      announce('');
      window.dispatchEvent(new Event(studyEvent));
      schedule();
    }
    const events=['csc-reading-positions-changed','csc-answers-changed','csc-notes-changed',studyChange];
    events.forEach(n=>window.addEventListener(n,schedule));
    window.addEventListener(IDIOMS_EVENT+'-applied',refresh);
    window.addEventListener('storage',refresh);
    window.addEventListener('online',schedule);
    window.addEventListener('focus',schedule);
    refresh();
    return ()=>{stopped=true;clearTimeout(timer);
      events.forEach(n=>window.removeEventListener(n,schedule));
      window.removeEventListener(IDIOMS_EVENT+'-applied',refresh);
      window.removeEventListener('storage',refresh);
      window.removeEventListener('online',schedule);
      window.removeEventListener('focus',schedule);
    };
  },[]);
  return null;
}
export function SyncSettings(){
  const [on,setOn]=useState(false);
  const [copy,setCopy]=useState(false);
  const [info,setInfo]=useState('');
  const [bound,setBound]=useState(false);
  useEffect(()=>{
    function refresh(){setOn(!!enabledScope());setBound(!!archiveScope()&&archiveScope()!=='guest');setInfo(status)}
    const events=[statusEvent,studyEvent,IDIOMS_EVENT+'-applied'];
    refresh();events.forEach(n=>window.addEventListener(n,refresh));
    return ()=>events.forEach(n=>window.removeEventListener(n,refresh));
  },[]);
  return <div className="mt-4 text-sm">
    <p>Sync notes, saved essays and answers, and reading positions on the devices you choose. Turning sync off switches back to this browser’s separate collection.</p>
    {!on && <label className="block mt-3"><input type="checkbox" checked={copy} onChange={e=>setCopy(e.target.checked)} /> Include this browser’s existing items</label>}
    <button className="edition-link min-h-11" disabled={!bound} onClick={()=>{
      try{enableSync(!on,copy);setCopy(false)}catch{setInfo('Unable to switch collections. Check storage.')}
    }}>{on?'Turn off sync on this device':'Enable sync on this device'}</button>
    {on && <button className="edition-link ml-4 min-h-11" onClick={()=>window.dispatchEvent(new Event(studyChange))}>Sync now</button>}
    <span role="status" className="block">{info}</span>
  </div>;
}
