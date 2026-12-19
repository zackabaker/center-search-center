import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getPublicPosts } from '../src/lib/parser';
import { READING_PATHS } from '../src/data/guide/reading-paths';
import { matches, notesOnDevice, storeNote, pathContinuation, notebookExport } from '../src/lib/commonplace';
import { activeSection, sections } from '../src/lib/site-sections';
import { splitPostParagraphs } from '../src/lib/post-paragraphs';
import epigraphs from '../src/data/epigraphs.json';
import { storeAnnotation, loadAnnotations } from '../src/hooks/useAnnotations';

test('the same five navigation choices cover nested desktop and phone routes', () => {
  assert.deepEqual(sections.map(s=>s.label),['Start','Explore','Search','Library','My Study']);
  for (const [url,expected] of Object.entries({
    '/':undefined, '/study':undefined, '/analytics':undefined,
    '/concepts/outside-option':'/guide','/topics':'/guide','/begin/p/abc':'/begin',
    '/post/on-deferral':'/browse','/oracle/a/money-and-debt':'/search',
    '/ask/shared/answer':'/search','/past-questions':'/my-study','/my-study':'/my-study',
  })) assert.equal(activeSection(url),expected);
});

test('the returning reader can follow every reading path and quote', () => {
  const posts=new Map(getPublicPosts().map(p=>[p.slug,p]));
  for (const path of READING_PATHS) for (const entry of path.posts) assert.ok(posts.has(entry.slug));
  assert.equal(epigraphs[0].slug,'originary-hypothesis-as-mobius-strip');
  assert.match(epigraphs[0].text,/^The originary hypothesis repels/);
  assert.equal(new Set(epigraphs.map(q=>q.text)).size,epigraphs.length);
  for (const q of epigraphs) {
    const paragraph=splitPostParagraphs(posts.get(q.slug)!.content)[Number(q.anchor.slice(2))-1];
    assert.ok(paragraph.includes(q.text),q.slug);
    if (q.slug==='why-generative-anthropology') assert.equal(q.author,'Peter Goldman');
  }
});

test('continue skips completed texts and keeps the first unfinished step',()=>{
  const path=READING_PATHS.find(p=>p.slug==='start-here')!;
  const positions=path.posts.map(p=>({...p,anchor:'p-4',percent:100,updatedAt:1}));
  assert.equal(pathContinuation(path,positions),undefined);
  positions[2].percent=42;
  assert.equal(pathContinuation(path,positions)?.slug,path.posts[2].slug);
});

test('search can combine words across the quote, title and private note',()=>{
  assert.ok(matches(' King   PARADOX ','Power and Paradox','Who could replace a king?'));
  assert.ok(!matches('king emperor','Who could replace a king?'));
  assert.ok(matches('',''));
});

test('local notes preserve their sources through edits, export and removal',()=>{
  const data=new Map<string,string>();
  const storage={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,v:string)=>data.set(key,v)};
  Object.defineProperties(globalThis,{window:{value:new EventTarget(),configurable:true},localStorage:{value:storage,configurable:true}});
  try {
    const note={id:'n1',title:'A thought',quote:'An original line',text:'First idea',slug:'on-deferral',anchor:'p-4',updated:3};
    assert.ok(storeNote(note));
    assert.ok(storeNote({...note,text:'New idea'}));
    assert.equal(notesOnDevice().length,1);
    assert.ok(storeAnnotation('on-deferral','Separate essay note'));
    assert.equal(loadAnnotations()['on-deferral'],'Separate essay note');
    storage.setItem('csc-history','private browsing');
    const exported=notebookExport(notesOnDevice(),[],[{ts:1,question:'What is a sign?',content:'[A text](/post/a#p-1)'}],[]);
    assert.match(exported,/New idea/);
    assert.match(exported,/center.study\/post\/on-deferral#p-4/);
    assert.match(exported,/center.study\/post\/a#p-1/);
    assert.doesNotMatch(exported,/First idea|private browsing/);
    assert.ok(storeNote(note,true));
    assert.deepEqual(notesOnDevice(),[]);
    assert.ok(storeAnnotation('on-deferral',''));
    assert.deepEqual(loadAnnotations(),{});
    storage.setItem=()=>{throw Error('storage blocked')};
    assert.equal(storeNote(note),false);
    assert.equal(storeAnnotation(note.slug,note.text),false);
  } finally {
    Reflect.deleteProperty(globalThis,'window');
    Reflect.deleteProperty(globalThis,'localStorage');
  }
});

import { clearReadingHistory, trackView } from '../src/hooks/useReadingHistory';
import { POSITIONS_KEY, POSITIONS_EVENT } from '../src/lib/reading-position';

test('clearing history removes resume points and progress but keeps deliberate saves',()=>{
  const data=new Map<string,string>();
  const storage={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,v:string)=>data.set(key,v),removeItem:(key:string)=>data.delete(key)};
  Object.defineProperties(globalThis,{window:{value:new EventTarget(),configurable:true},localStorage:{value:storage,configurable:true}});
  try {
    trackView({slug:'on-deferral',title:'On Deferral',date:null,source:'gablog'});
    assert.match(data.get('csc-history')!,/on-deferral/);
    for(const key of [POSITIONS_KEY,'csc-read-posts','csc-reading-path','csc-reading-list','csc-annotations']) data.set(key,'example');
    let changes=0;
    window.addEventListener(POSITIONS_EVENT,()=>changes++);
    clearReadingHistory();
    assert.equal(changes,1);
    assert.deepEqual([...data.keys()],['csc-reading-list','csc-annotations']);
  } finally {
    Reflect.deleteProperty(globalThis,'window');
    Reflect.deleteProperty(globalThis,'localStorage');
  }
});
