import { archiveScope } from './idioms';
import { reconcile, recordKey, studyKeys, validBook, type Book } from './study-data';

export const studyEvent='study-refresh';
export const studyChange='study-change';
const opt=(scope:string)=>'study-enabled:'+scope;
export function enabledScope(){
  try{
    const scope=archiveScope();
    return scope && scope!=='guest' && localStorage.getItem(opt(scope))==='yes'?scope:'';
  }catch{return ''}
}
function scoped(key:string,scope:string){return scope?key+':'+scope:key}
export function studyKey(key:string){return scoped(key,enabledScope())}
export function enableSync(enabled:boolean,copy=false) {
  const scope=archiveScope();
  if(!scope||scope==='guest')throw Error();
  if(enabled&&copy) write(scope,reconcile({},snapshot(''),snapshot(scope)));
  localStorage.setItem(opt(scope),enabled?'yes':'no');
  window.dispatchEvent(new Event(studyEvent));
  window.dispatchEvent(new Event(studyChange));
}
function snapshot(scope:string) {
  const book:Book={};
  studyKeys.forEach((key,k)=>{
    const raw=JSON.parse(localStorage.getItem(scoped(key,scope))||(k===1?'{}':'[]'));
    const values=k===1?Object.entries(raw).map(([slug,text])=>({slug,text})):raw;
    for(const r of values) book[recordKey(k,r)]=r;
  });
  if(!validBook(book))throw Error('Invalid data');
  return book;
}
function write(scope:string,book:Book) {
  studyKeys.forEach((key,k)=>{
    const rows=Object.entries(book).filter(([id])=>id.startsWith(k+'-')).map(([,r])=>r);
    const time=(x:Book[string])=>Number(x.ts??x.updated??x.updatedAt??Date.parse(String(x.savedAt)));
    const raw=JSON.stringify(k===1?Object.fromEntries(rows.map(r=>[r.slug,r.text])):rows.sort((a,b)=>time(b)-time(a)));
    const id=scoped(key,scope);
    if(raw!==localStorage.getItem(id))localStorage.setItem(id,raw);
  });
}
export async function synchronize(scope:string) {
  const baseKey='study-base:'+scope;
  const headers={'x-archive-scope':scope,'content-type':'application/json'};
  for(let i=0;i<3;i++){
    const r=await fetch('/api/me/study',{headers,cache:'no-store'});
    if(!r.ok) throw Error();
    const {book,version}=await r.json();
    if(!validBook(book)||enabledScope()!==scope)return;
    const base=JSON.parse(localStorage.getItem(baseKey)||'{}');
    const local=snapshot(scope);
    const next=reconcile(base,local,book);
    if(JSON.stringify(next)!==JSON.stringify(book)){
      const put=await fetch('/api/me/study',{method:'PUT',headers,body:JSON.stringify({version,book:next})});
      if(put.status===409)continue;
      if(!put.ok)throw Error();
    }
    if(enabledScope()!==scope)return;
    const final=reconcile(local,snapshot(scope),next);
    write(scope,final);
    localStorage.setItem(baseKey,JSON.stringify(next));
    window.dispatchEvent(new Event(studyEvent));
    return;
  }
  throw Error();
}
