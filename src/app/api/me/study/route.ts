import { createHash, randomUUID } from 'node:crypto';
import { getUser } from '@/lib/auth';
import { isSameOrigin, rateLimit } from '@/lib/rate-limit';
import { getKV } from '@/lib/kv';
import { validBook, type Book } from '@/lib/study-data';
import { getStudy, saveStudy } from '@/lib/user-store';

const headers={'Cache-Control':'private, no-store'};
function session(req:Request){
  const user=getUser(req);
  if(!user)return;
  const scope=createHash('sha256').update('archive:'+user.sub).digest('hex');
  if(req.headers.get('x-archive-scope')===scope)return user.sub;
}
export async function GET(req:Request){
  const sub=session(req);
  if(!sub)return new Response(null,{status:401,headers});
  if(!rateLimit('study-get:'+sub,60,60000).ok)return new Response(null,{status:429,headers});
  return Response.json(await getStudy(sub),{headers});
}
export async function PUT(req:Request){
  const sub=session(req);
  if(!sub||!isSameOrigin(req))return new Response(null,{status:403,headers});
  if(!rateLimit('study-put:'+sub,30,60000).ok)return new Response(null,{status:429,headers});
  const raw=await req.text();
  if(raw.length>900000)return new Response(null,{status:413,headers});
  let b:{version:string;book:Book};
  try{b=JSON.parse(raw)}catch{return new Response(null,{status:400,headers})}
  if(!b||typeof b.version!=='string'||!validBook(b.book))return new Response(null,{status:400,headers});
  if(!getKV()&&process.env.NODE_ENV==='production')return new Response(null,{status:503,headers});
  const version=randomUUID();
  const ok=await saveStudy(sub,b.version,{version,book:b.book});
  return new Response(null,{status:ok?204:409,headers});
}
