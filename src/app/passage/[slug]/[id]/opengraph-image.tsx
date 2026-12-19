import { renderOgCard, OG_SIZE } from '@/lib/og-card';
import { publicSelection } from '@/lib/public-selection';
import { notFound } from 'next/navigation';
export const alt='A passage from Center Study';
export const size=OG_SIZE;
export const contentType='image/png';
export const revalidate=86400;
export default async function Image({params}:{params:Promise<{slug:string;id:string}>}){
  const {slug,id}=await params;
  const q=publicSelection(slug,id);
  if(!q)notFound();
  const quote=q.text.length>240?q.text.slice(0,240).replace(/\s+\S*$/,'')+'…':q.text;
  const credit=q.author+' · '+q.title;
  return renderOgCard({passage:true,eyebrow:'center.study   /   ¶ '+q.anchor.slice(2),quote,
    meta:credit.length>132?credit.slice(0,130)+'…':credit});
}
