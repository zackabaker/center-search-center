import { splitPostParagraphs } from './post-paragraphs';
export type Citation={title:string;slug:string;author:string;source:string;date:string|null;text:string;anchor:string};
export const normalizeQuote=(s:string)=>s.replace(/\s+/g,' ').trim();
// A corruption check, never an identity or a permission token. The recipient
// always reads the words from the public source, never from the supplied URL.
function checksum(s:string){
  let n=0;
  for(let i=0;i<s.length;i++)n=(Math.imul(n,31)+s.charCodeAt(i))>>>0;
  return n.toString(36);
}
export function passageId(content:string,anchor:string,selection:string){
  const paragraphs=splitPostParagraphs(content).map(normalizeQuote);
  const text=normalizeQuote(selection);
  if(text.length<2||text.length>2000)return;
  const i=Number(anchor.slice(2))-1;
  if(!paragraphs[i])return;
  const at=paragraphs.slice(i,i+1000).join(' ').indexOf(text);
  if(at<0 || at>=paragraphs[i].length)return;
  return [i+1,at.toString(36),text.length.toString(36),checksum(text)].join('-');
}
export function resolveSelection(content:string,id:string){
  const m=/^([1-9]\d{0,5})-([a-z0-9]{1,6})-([a-z0-9]{1,3})-([a-z0-9]{1,7})$/.exec(id);
  if(!m)return;
  const i=Number(m[1])-1, at=parseInt(m[2],36),len=parseInt(m[3],36);
  const paras=splitPostParagraphs(content).map(normalizeQuote);
  if(!paras[i]||at>=paras[i].length||len<2||len>2000)return;
  const text=paras.slice(i,i+1000).join(' ').slice(at,at+len);
  if(text.length!==len||checksum(text)!==m[4])return;
  return {anchor:'p-'+(i+1),text};
}
export function messageFor(c:Citation,link:string){
  return '“'+c.text+'”\n\n— '+c.author+', “'+c.title+'”\n'+link;
}
