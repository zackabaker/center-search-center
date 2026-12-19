import { notFound } from 'next/navigation';
import {publicSelection} from '@/lib/public-selection';
import SharedQuote from '@/components/reader/SharedQuote';
type Props={params:Promise<{slug:string;id:string}>};
export async function generateMetadata({params}:Props){
  const {slug,id}=await params;
  const q=publicSelection(slug,id);
  if(!q)notFound();
  return {title:q.author+' · '+q.title,description:q.text.slice(0,220),robots:{index:false,follow:true}};
}
export default async function Page({params}:Props){
  const {slug,id}=await params;
  const q=publicSelection(slug,id);
  if(!q)notFound();
  return <SharedQuote citation={q} path={'/passage/'+slug+'/'+id}/>;
}
