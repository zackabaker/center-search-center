// Only intentional saves and resume positions. Never send general browser
// history, search terms, account identity or private reading-path URLs.
export const studyKeys=['csc-commonplace-v1','csc-annotations','csc-reading-list','csc-bookmarked-answers-v1','csc-reading-positions'] as const;
type Row=Record<string,unknown>;
export type Book=Record<string,Row>;
const safe=(x:unknown)=>typeof x==='string' && /^[\w-]{1,220}$/.test(x) && !Object.hasOwn(Object.prototype,x);
const str=(x:unknown,n=60000)=>typeof x==='string' && x.length<=n;
const valid=(k:number,r:Row)=>{
  if(k===3) return str(r.question,4000)&&str(r.content)&&Number.isSafeInteger(r.ts);
  if(k===0) return safe(r.id)&&str(r.title)&&str(r.text)&&Number.isFinite(r.updated)
    && (r.slug===undefined || safe(r.slug))&&(r.quote===undefined||str(r.quote))&&(!r.anchor||/^p-\d+$/.test(String(r.anchor)));
  if(!safe(r.slug))return false;
  if(k===1)return str(r.text);
  if(!str(r.title))return false;
  if(k===2)return str(r.source)&&str(r.savedAt)&&(r.date===null||str(r.date));
  return typeof r.anchor==='string' && /^p-\d+$/.test(r.anchor)&&Number.isFinite(r.updatedAt)&&Number.isFinite(r.percent);
};
export function recordKey(k:number,r:Row){return k+'-'+(k===0?r.id:k===3?r.ts:r.slug)}
export function validBook(value:unknown):value is Book {
  if(!value || typeof value!=='object'||Array.isArray(value))return false;
  const entries=Object.entries(value);
  return entries.length<=3000 && entries.every(([id,row])=>{
    const k=Number(id[0]);
    return k>=0&&k<studyKeys.length&&row&&typeof row==='object'&&valid(k,row)&&id===recordKey(k,row);
  });
}
// Apply only local changes relative to the last common snapshot. A stale
// tab that did nothing cannot resurrect a deleted item or discard a new one.
export function reconcile(base:Book, local:Book, remote:Book) {
  const result={...remote};
  for(const id of new Set([...Object.keys(base),...Object.keys(local)])){
    if(JSON.stringify(base[id])===JSON.stringify(local[id]))continue;
    const mine=local[id],theirs=remote[id];
    if(!mine){
      if(JSON.stringify(base[id])===JSON.stringify(theirs)) delete result[id];
    } else if(!theirs || Number(theirs.updatedAt??theirs.updated??0)<=Number(mine.updatedAt??mine.updated??0)){
      result[id]=mine;
    }
  }
  return result;
}
