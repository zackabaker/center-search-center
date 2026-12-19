import { getPublicPosts } from './parser';
import { resolveSelection } from './shared-passage';
export function publicSelection(slug:string,id:string){
  const p=getPublicPosts().find(x=>x.slug===slug);
  const q=p&&resolveSelection(p.content,id);
  if(!p||!q)return;
  const author=p.author || (p.source==='chronicle'?'Eric Gans':p.source==='ap'?'Various authors':
    ['substack','reddit','twitter'].includes(p.source)?'Dennis Bouvard (Adam Katz)':'Adam Katz');
  return {...q,slug,title:p.title,date:p.date||null,source:p.source,author};
}
