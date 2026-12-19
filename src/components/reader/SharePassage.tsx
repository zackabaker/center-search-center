'use client';
import {useEffect,useRef,useState} from 'react';
import {messageFor,passageId,type Citation} from '@/lib/shared-passage';
import { passagePalette as colors } from '@/lib/passage-palette';
import { logAction } from '@/lib/log-action';

export function sharePath(c:Citation,content?:string){
  const id=content && passageId(content,c.anchor,c.text);
  return id?'/passage/'+c.slug+'/'+id:'/post/'+c.slug+'#'+c.anchor;
}

async function imageFile(c:Citation){
  await document.fonts.ready;
  const canvas=document.createElement('canvas');
  canvas.width=1200;
  const ctx=canvas.getContext('2d')!;
  const style = getComputedStyle(document.documentElement);
  const serif = (style.getPropertyValue('--font-source-serif').trim() || 'Georgia') + ', Georgia, serif';
  const sans = (style.getPropertyValue('--font-archivo').trim() || 'Arial') + ', sans-serif';
  const size = c.text.length < 110 ? 74 : c.text.length < 260 ? 58 : c.text.length < 500 ? 50 : c.text.length < 900 ? 44 : 38;
  const quoteFont = size + 'px ' + serif;
  const titleFont = 'italic 35px ' + serif;
  const authorFont = '600 31px ' + sans;
  await Promise.all([quoteFont,titleFont,authorFont].map(font=>document.fonts.load(font).catch(()=>{})));

  function wrap(text:string, font:string, width=1020) {
    const brush=canvas.getContext('2d')!;
    brush.font=font;
    const lines:string[]=[];
    let line='';
    for(const word of text.trim().split(/\s+/)){
      const candidate=line ? line+' '+word : word;
      if(brush.measureText(candidate).width<=width){line=candidate;continue}
      if(line)lines.push(line);
      line='';
      for(const char of word){
        if(brush.measureText(line+char).width>width){lines.push(line);line=''}
        line+=char;
      }
    }
    return [...lines,line];
  }
  const text='“'+c.text+'”';
  let lines=wrap(text,quoteFont);
  // Balance short quotes so the final line doesn't hang on a word or two.
  if(lines.length>1 && lines.length<10){
    for(let w=1000;w>=800;w-=20){
      const balanced=wrap(text,quoteFont,w);
      if(balanced.length!==lines.length)break;
      lines=balanced;
    }
  }
  const title=wrap(c.title,titleFont);
  const author=wrap(c.author,authorFont);
  const step=Math.round(size*1.24);
  const footHeight=author.length*40+title.length*46+100;
  canvas.height=Math.max(810,280+step*lines.length+footHeight);
  ctx.fillStyle=colors.paper;
  ctx.fillRect(0,0,1200,canvas.height);
  ctx.fillStyle=colors.ink;
  for(let n=0;n<8;n++){
    ctx.beginPath();
    ctx.arc(117+24*Math.sin(n*Math.PI/4),86+24*Math.cos(n*Math.PI/4),4.5,0,2*Math.PI);
    ctx.fill();
  }
  ctx.fillStyle=colors.center;
  ctx.beginPath();ctx.arc(117,86,7,0,2*Math.PI);ctx.fill();
  ctx.fillStyle=colors.accent;
  ctx.font='600 32px '+sans;
  ctx.fillText('center.study',169,97);
  ctx.textAlign='right';
  ctx.font='28px '+sans;
  ctx.fillStyle=colors.muted;
  ctx.fillText('¶ '+c.anchor.slice(2),1110,97);
  ctx.textAlign='left';
  ctx.fillStyle=colors.line;
  ctx.fillRect(90,144,1020,2);

  const foot=canvas.height-footHeight;
  const start=(144+foot-step*lines.length)/2+size*.69;
  ctx.fillStyle=colors.ink;
  ctx.font=quoteFont;
  lines.forEach((line,i)=>ctx.fillText(line,90,start+i*step));
  ctx.fillStyle=colors.center;
  ctx.fillRect(90,foot,68,4);
  ctx.fillStyle=colors.accent;
  ctx.font=authorFont;
  author.forEach((line,i)=>ctx.fillText(line,90,foot+57+i*40));
  ctx.fillStyle=colors.muted;
  ctx.font=titleFont;
  title.forEach((line,i)=>ctx.fillText(line,90,foot+64+author.length*40+i*46));
  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'));
  if(blob)return new File([blob],'center-study-quote.png',{type:'image/png'});
}
export default function SharePassage({citation:c,close,content,linkPath}:{citation:Citation;close:()=>void;content?:string;linkPath?:string}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [path,setPath]=useState(linkPath||'');
  const [file,setFile]=useState<File>();
  const [preview,setPreview]=useState('');
  const [notice,setNotice]=useState('');
  const [manual,setManual]=useState('');
  useEffect(()=>{
    const el=dialog.current!;
    el.showModal();
    let alive=true,url='';
    const ctl=new AbortController();
    if(!linkPath){
      const load=content?Promise.resolve(content):fetch('/api/corpus/'+encodeURIComponent(c.slug),{signal:ctl.signal})
        .then(r=>r.ok?r.json():null).then(p=>p?.content);
      load.then(raw=>{if(alive)setPath(sharePath(c,raw))}).catch(()=>{if(alive)setPath(sharePath(c))});
    }
    imageFile(c).then(f=>{if(alive&&f){setFile(f);url=URL.createObjectURL(f);setPreview(url)}}).catch(()=>{});
    return ()=>{alive=false;ctl.abort();el.close();if(url)URL.revokeObjectURL(url)};
  },[c,content,linkPath]);
  const url=path && new URL(path,location.origin==='null'?'https://center.study':location.origin).href;
  const message=messageFor(c,url);
  function track(kind:'quote-image'|'quote-copy'|'quote-native'|'quote-link'){
    logAction(kind);
    if(linkPath && kind!=='quote-image' && location.hash!=='#preview') logAction('quote-forward');
  }
  async function copy(linkOnly:boolean){
    const payload=linkOnly?url:message;
    try{await navigator.clipboard.writeText(payload);setManual('');setNotice(linkOnly?'Link copied':'Quote and link copied');track(linkOnly?'quote-link':'quote-copy')}
    catch{setManual(payload);setNotice('Select and copy below.')}
  }
  async function share(picture:boolean){
    try{
      await navigator.share(picture&&file?{files:[file],text:url}:{text:message});
      track(picture?'quote-image':'quote-native');
    }catch(e){if((e as Error).name!=='AbortError')setNotice('Use Copy quote and link instead.')}
  }
  return <dialog className="quote-dialog" ref={dialog} aria-label="Share passage" onClick={e=>e.stopPropagation()} onCancel={e=>{e.stopPropagation();e.preventDefault();close()}}>
    <div className="flex justify-between items-center">
      <h2 className="font-serif text-2xl">Share passage</h2>
      <button className="size-11 text-2xl" onClick={close} aria-label="Close sharing">×</button>
    </div>
    <div className="original-quote my-4 max-h-[36dvh] overflow-auto whitespace-pre-wrap break-words text-lg">{message.slice(0,message.lastIndexOf('\n'))}
      <div className="text-sm mt-3 break-all text-[var(--accent)]">{url||'Finding the original…'}</div>
    </div>
    {path.startsWith('/post/')&&<p className="text-sm">This link opens the source paragraph.</p>}
    {path.startsWith('/passage/')&&<a className="edition-link inline-block mb-3" href={path+"#preview"} target="_blank" rel="noopener">Preview recipient page ↗</a>}
    <div className="flex flex-wrap gap-x-5 gap-y-1 items-center">
      <button disabled={!path} className="bg-[var(--accent)] text-[var(--background)] px-4 rounded-md" onClick={()=>copy(false)}>Copy quote and link</button>
      {typeof navigator.share==='function'&&<button disabled={!path} onClick={()=>share(false)}>Share…</button>}
      <button disabled={!path} onClick={()=>copy(true)}>Copy link</button>
    </div>
    <p role="status" className="text-sm mt-2">{notice}</p>
    {manual&&<textarea aria-label="Copy manually" value={manual} readOnly rows={5} className="w-full" onFocus={e=>e.target.select()}/>}
    {preview&&<details className="mt-3 border-t border-[var(--hairline)]">
      <summary className="py-3 cursor-pointer">Share as an image</summary>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={preview} alt="Preview of the quote with its attribution" className="w-full border border-[var(--hairline)]" />
      <a className="edition-link inline-flex py-3 mr-5" download="center-study-quote.png" href={preview} onClick={()=>track('quote-image')}>Download PNG</a>
      {path&&file&&navigator.canShare?.({files:[file]})&&<button onClick={()=>share(true)}>Share image and link…</button>}
    </details>}
  </dialog>;
}
