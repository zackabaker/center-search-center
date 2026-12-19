import {POST as activity} from '../src/app/api/activity/route';
import {strict as assert} from 'node:assert';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import {directory} from '../src/data/guide/concept-directory';
import {explanation} from '../src/lib/permanent-explanation';
import {passageId,resolveSelection,messageFor} from '../src/lib/shared-passage';
import {getPublicPosts} from '../src/lib/parser';
import {publicSelection} from '../src/lib/public-selection';
import {parseStage} from '../src/lib/study-progress';
import {reconcile,validBook} from '../src/lib/study-data';
import {pathHref} from '../src/lib/path-memory';
import {sessionCookies} from '../src/lib/auth';
import {GET,PUT} from '../src/app/api/me/study/route';
import {deleteAccountData} from '../src/lib/user-store';
import {citationTarget} from '../src/lib/source-link';
import {locate,exactMatch} from '../src/lib/passage-context';

test('published concept quotations open in context and round-trip to the original selected words',()=>{
 const posts=new Map(getPublicPosts().map(p=>[p.slug,p]));
 for(const {slug} of directory){
  const x=explanation(slug)!;
  assert.equal(new Set(x.picks.map(p=>p.url)).size,3,slug);
  for(const p of x.picks){
    const c={...p,anchor:p.url.split('#')[1],date:null};
    const post=posts.get(c.slug)!;
    const view=locate({...post,author:p.author},c)!;
    assert.equal(exactMatch(view.text,c),c.text.replace(/\s+/g,' '),p.url);
    const id=passageId(post.content,c.anchor,c.text);
    assert.ok(id,p.url);
    assert.equal(publicSelection(c.slug,id)?.text,c.text.replace(/\s+/g,' '));
    assert.ok(messageFor(c,p.url).endsWith(p.url));
    assert.equal(citationTarget(p.url)?.anchor,c.anchor);
  }
 }
});
test('private context never enters quote links and changed words fail closed',()=>{
 const id=passageId('First line.\n\nSecond line.','p-1','line. Second')!;
 assert.ok(id);assert.equal(resolveSelection('First line.\n\nSecond line.',id)?.text,'line. Second');
 assert.equal(resolveSelection('First line.\n\nAltered line.',id),undefined);
 assert.equal(passageId('Hello','p-2','Hello'),undefined);
 assert.equal(citationTarget('//external.com/post/a#p-1'),undefined);
 assert.equal(citationTarget('/post/a'),undefined);
 assert.equal(pathHref({slug:'text',title:'Essay',anchor:'p-3'},'/begin/p/abcdef'),'/post/text?back=%2Fbegin%2Fp%2Fabcdef#p-3');
});
test('anonymous study fields are fixed and return counts require a mature day',()=>{
 assert.ok(parseStage('study:ask:again:20000',20007));
 for(const value of ['study:ask:again:20000','study:ask:my-text:20000','study:ask:source:20000?x'])assert.equal(parseStage(value,20000),undefined);
 assert.equal(parseStage('study:ask:again:20000',20008),undefined);
});
test('cross-device edits preserve concurrent additions without reviving deleted material',()=>{
 const base={'1-essay':{slug:'essay',text:'first'}};
 const other={'1-b':{slug:'b',text:'second'}};
 assert.ok(validBook(base));
 assert.ok(!validBook({'1-essay':{slug:'../essay',text:'test'}}));
 assert.deepEqual(reconcile(base,base,other),other);
 assert.deepEqual(reconcile(base,{}, {...base,...other}),other);
});
test('private account storage refuses stale writes and isolates sessions',async(t)=>{
 if(Object.keys(process.env).some(k=>/KV_REST_API_URL|UPSTASH_REDIS_REST_URL/.test(k)))return t.skip('Requires an isolated local test store');
 Object.assign(process.env,{GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test',AUTH_SECRET:'local-only-test'});
 const url='http://localhost/api/me/study';
 function req(sub:string,body?:object,as=sub){
   const cookie=sessionCookies(new Request(url),{sub,email:sub+'@example.com',name:sub,picture:''})[0].split(';')[0];
   return new Request(url,{headers:{cookie,'x-archive-scope':createHash('sha256').update('archive:'+as).digest('hex'),origin:'http://localhost'},method:body?'PUT':'GET',body:JSON.stringify(body)});
 }
 const body={version:'',book:{'1-essay':{slug:'essay',text:'my note'}}};
 assert.equal((await GET(new Request(url))).status,401);
 assert.equal((await PUT(req('a',body,'b'))).status,403);
 assert.equal((await PUT(req('a',body))).status,204);
 assert.equal((await PUT(req('a',body))).status,409);
 assert.deepEqual((await (await GET(req('a'))).json()).book,body.book);
 assert.deepEqual((await (await GET(req('b'))).json()).book,{});
 await deleteAccountData('a');
 assert.deepEqual((await (await GET(req('a'))).json()).book,{});
});
test('passage activity counts only public paths and separates owners and automated requests',async(t)=>{
  const config={centerstudy_KV_REST_API_URL:'https://analytics.invalid',centerstudy_KV_REST_API_TOKEN:'local-test'};
  for(const [k,v] of Object.entries(config)){
    const old=process.env[k];
    t.after(()=>{if(old===undefined)delete process.env[k];else process.env[k]=old;});
    process.env[k]=v;
  }
  const commands:string[][]=[];
  t.mock.method(globalThis,'fetch',async(_:unknown,init:RequestInit)=>{
    const batch=JSON.parse(String(init.body));
    commands.push(...batch);
    return Response.json(batch.map(()=>({result:1})));
  });
  const path='/passage/the-generativity-of-deferral/9-30-4u-vrm4j7';
  async function send(action:string,mine=false,agent='Mozilla/5.0'){
    return (await activity(new Request('http://localhost/api/activity',{
      method:'POST',headers:{origin:'http://localhost','user-agent':agent},
      body:JSON.stringify({sid:'testvisit',path:path+'?q=never-log-this',ev:'ux:quote-'+action,mine})
    }))).json();
  }
  for(const action of ['open','save','forward']) assert.equal((await send(action)).stored,true);
  await send('save',true);
  assert.equal((await send('open',false,'GPTBot')).stored,false);
  const fields=commands.filter(row=>row[0].toLowerCase()==='hincrby').map(row=>row[2]);
  assert.deepEqual(fields.filter(k=>k.startsWith('quote:')),['quote:open:'+path,'quote:save:'+path,'quote:forward:'+path]);
  assert.ok(!JSON.stringify(commands).includes('never-log-this'));
});
