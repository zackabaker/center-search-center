export type PathStep={slug:string;title:string;anchor?:string|null};
export type PersonalPath={id:string;posts:PathStep[]};
export const pathKey='csc-personal-path';
export function personalPath(): PersonalPath|undefined {
  try {
    const p=JSON.parse(localStorage.getItem(pathKey)||'null');
    if (p && /^[a-z0-9]{6,32}$/i.test(p.id) && Array.isArray(p.posts)
      && p.posts.every((x:PathStep)=>typeof x.title==='string' && /^[a-z0-9-]+$/i.test(x.slug))) return p;
  } catch {}
}
export function pathHref(step:PathStep,back:string){
  const hash=step.anchor && /^p-\d+$/.test(step.anchor)?'#'+step.anchor:'';
  return '/post/'+step.slug+'?back='+encodeURIComponent(back)+hash;
}
