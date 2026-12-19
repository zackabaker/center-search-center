'use client';

import Link from 'next/link';
import SharePassage from '@/components/reader/SharePassage';
import {passageId, type Citation} from '@/lib/shared-passage';
import { useEffect, useRef, useState } from 'react';
import { SyncSettings } from '@/components/StudySync';
import { enabledScope } from '@/lib/study-sync';
import { citations } from '@/lib/answer-reading';
import { AccountInvitation } from '@/components/AccountInvitation';
import { PassageImport } from '@/components/AccountSync';
import ContinueStudy from '@/components/ContinueStudy';
import CommunitySettings from '@/components/community/CommunitySettings';
import { useReadingHistory } from '@/hooks/useReadingHistory';
import { useReadingList } from '@/hooks/useReadingList';
import { loadAnnotations, storeAnnotation } from '@/hooks/useAnnotations';
import { fetchAccount, type AccountState } from '@/lib/account-client';
import { ANSWERS_CHANGED, readHistory, readSavedAnswers, sameAnswer, toggleSavedAnswer } from '@/lib/answer-record';
import { IDIOMS_EVENT, loadIdioms, passageHref, rememberPassage, removeIdiom, type Idiom } from '@/lib/idioms';
import { loadPositions, POSITIONS_EVENT, resumeHref } from '@/lib/reading-position';
import { latestKey, NOTE_EVENT, matches, notebookExport, notesOnDevice, storeNote, type NotebookNote } from '@/lib/commonplace';
import styles from './Notebook.module.css';

const tabs = { overview:'Overview', passages:'Passages', questions:'Questions', notes:'Notes', reading:'Reading', settings:'Settings' };
const studyHref = (key:string) => key==='overview' ? '/my-study' : '/my-study?tab='+key;

function snapshot() {
  return {
    saved: readSavedAnswers(), questions: readHistory(), quotes: loadIdioms(),
    notes: notesOnDevice(), annotations: loadAnnotations(), positions: loadPositions(),
  };
}

function sourceLink(item: Idiom) {
  return passageHref(item.slug,item.anchor,item.text)+(item.anchor?'#'+item.anchor:'');
}

function exportBook(text:string) {
  const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');
  a.href=url;
  a.download='my-study.txt';
  a.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1500);
}

export default function Notebook({section}:{section:string}) {
  const tab = Object.hasOwn(tabs,section) ? section : 'overview';
  const [state,setState]=useState<ReturnType<typeof snapshot>>();
  const [account,setAccount]=useState<AccountState>();
  const [query,setQuery]=useState('');
  const [message,setMessage]=useState('');
  const [share,setShare]=useState<{citation:Citation;content:string}>();
  const [loading,setLoading]=useState('');
  async function shareSaved(item:Idiom){
    if (!item.anchor || loading) return;
    setLoading(item.id);
    setMessage('');
    try {
      const r=await fetch('/api/corpus/'+encodeURIComponent(item.slug));
      if(!r.ok) throw Error();
      const {title,author,date,slug,source,content}=await r.json();
      if(!passageId(content,item.anchor,item.text))throw Error();
      setShare({citation:{title,author,date,slug,source,text:item.text,anchor:item.anchor},content});
    } catch { setMessage('Couldn’t verify the saved passage. Open the source and select it again.'); }
    finally {setLoading('')}
  }
  const [edit,setEdit]=useState<NotebookNote>();
  const [recent,setRecent]=useState(true);
  const [remove,setRemove]=useState('');
  const editor=useRef<HTMLFormElement>(null);
  const {list,toggle}=useReadingList();
  const {history}=useReadingHistory();

  useEffect(()=>{
    const refresh=()=>{
      setState(snapshot());
      try { setRecent(localStorage.getItem(latestKey)!=='1'); } catch {}
    };
    refresh();
    void fetchAccount().then(setAccount);
    const events=['study-refresh','storage','pageshow',IDIOMS_EVENT,IDIOMS_EVENT+'-applied',POSITIONS_EVENT,ANSWERS_CHANGED,NOTE_EVENT];
    events.forEach(e=>window.addEventListener(e,refresh));
    return ()=>events.forEach(e=>window.removeEventListener(e,refresh));
  },[]);
  const editId=edit?.id;
  useEffect(()=>{
    if (!editId) return;
    editor.current?.scrollIntoView({block:'center'});
    editor.current?.querySelector('textarea')?.focus({preventScroll:true});
  },[editId]);
  if (!state) return <p role="status">Loading My Study…</p>;

  const postNotes=Object.entries(state.annotations).map(([slug,text])=>({
    id:'essay:'+slug, slug, text, updated:0,
    title:[...state.positions,...list,...history,...state.quotes].find(p=>p.slug===slug)?.title ?? slug.replace(/-/g,' '),
  }));
  const notes:NotebookNote[]=[...state.notes,...postNotes];
  const overview=tab==='overview';
  const range=<T,>(rows:T[])=>overview&&!query.trim()?rows.slice(0,3):rows;
  const entries=range(notes.filter(n=>matches(query,n.title,n.text,n.quote)));
  const quotes=range(state.quotes.filter(q=>matches(query,q.title,q.text)));
  const questions=range([...state.saved,...state.questions.filter(q=>!state.saved.some(s=>sameAnswer(s,q)))].filter(q=>matches(query,q.question,q.content)));
  const progress=state.positions.filter(p=>p.percent<100);
  const reading=range([...list,...progress.filter(p=>!list.some(x=>x.slug===p.slug)),...history.filter(p=>![...list,...progress].some(x=>x.slug===p.slug))].filter(x=>matches(query,x.title)));

  function draft(q?:Idiom) {
    if (edit) { editor.current?.scrollIntoView({block:'center'}); setMessage('Save or cancel the open note first.'); return; }
    setMessage('');
    setEdit({id:crypto.randomUUID(),updated:Date.now(),title:q?.title??'',text:'',slug:q?.slug,quote:q?.text,anchor:q?.anchor??undefined});
  }
  function write(n:NotebookNote, erase=false) {
    const ok=n.id.startsWith('essay:') && n.slug ? storeAnnotation(n.slug,erase?'':n.text)
      : storeNote({...n,title:n.title.trim() || n.text.trim().split('\n')[0].slice(0,60), updated:Date.now()},erase);
    if (ok) { setEdit(undefined);setMessage(erase?'Note removed.':'Note saved on this device.'); }
    else setMessage('Cannot update your note. Check browser storage and try again.');
  }
  function confirmRemove(id:string,action:()=>void) {
    return remove===id ? <>
      <button onClick={()=>{action();setRemove('');}}>Confirm removal</button>
      <button onClick={()=>setRemove('')}>Keep</button>
    </>:<button onClick={()=>setRemove(id)}>Remove</button>;
  }
  function heading(name:keyof typeof tabs) {
    return <h2>{overview ? <Link href={studyHref(name)}>{tabs[name]} <span aria-hidden>→</span></Link> : tabs[name]}</h2>;
  }
  const searching=!!query.trim();
  const blank=!searching && !notes.length && !state.quotes.length && !questions.length && !reading.length;
  const noMatch=searching && !entries.length && !quotes.length && !questions.length && !reading.length;
  const accountPanel=account?.user ? <div className={styles.account}>
    <div>
      <h2>Your account</h2>
      <p className="edition-muted">Saved passages sync across devices. Your account records reading and search history. </p>
      <SyncSettings />
    </div>
    <Link className={styles.textlink} href="/profile">Manage profile →</Link>
  </div> : account?.configured ? <AccountInvitation account={account}
    next={state.quotes.length ? studyHref('passages') : studyHref(tab)} />
    : tab==='settings' && account && <p className="edition-muted my-6">Sign-in is unavailable here. You can still save notes and passages on this device.</p>;

  return <>
    <nav className={styles.tabs} aria-label="My Study">
      {Object.entries(tabs).map(([k,label])=><Link aria-current={k===tab?'page':undefined} key={k} href={studyHref(k)}>{label}</Link>)}
    </nav>
    <div role="status" className="text-sm text-[var(--accent)] mb-3 empty:hidden">{message}</div>
    {tab==='settings' ? <>
      <section className={styles.group}><h2>On this device</h2>
        <label className="flex gap-3 py-3 cursor-pointer"><input type="checkbox" checked={recent} onChange={e=>{
          try { localStorage.setItem(latestKey,e.target.checked?'0':'1');setRecent(e.target.checked); }
          catch {setMessage('Browser preferences could not be saved.');}
        }}/>Show my latest reading and question on the homepage</label>
        <div className={styles.actions}>
          <Link href="/reading-list?tab=history">Manage reading history</Link><Link href="/past-questions">Manage past questions</Link>
        </div>
      </section>
      <p className="edition-muted my-5">Anyone using this browser may see locally saved notes, bookmarks and history.</p>
      {accountPanel}
      <PassageImport />
      <CommunitySettings />
    </> : <>
      <div className={styles.tools}>
        <input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={overview?'Search My Study…':'Search '+tab+'…'} aria-label="Filter My Study"/>
        {!edit && <button onClick={()=>draft()}>+ New note</button>}
      </div>
      {edit && <form ref={editor} className={styles.editor} onSubmit={e=>{e.preventDefault();write(edit);}}>
        <p className="edition-label">Private note · {enabledScope()?'My account':'This browser'}</p>
        {edit.quote && <blockquote>{edit.quote}</blockquote>}
        {edit.id.startsWith('essay:') ? <p>{edit.title}</p> :
          <label>Title<input maxLength={220} value={edit.title} placeholder="Optional" onChange={e=>setEdit({...edit,title:e.target.value})}/></label>}
        <label>Note<textarea required value={edit.text} rows={4} onChange={e=>setEdit({...edit,text:e.target.value})}/></label>
        <div className="flex gap-6"><button className={styles.primary} disabled={!edit.text.trim()}>Save note</button>
          <button type="button" onClick={()=>{setEdit(undefined);setMessage('');}}>Cancel</button></div>
      </form>}
      {overview && !searching && <ContinueStudy inBook />}
      {!account?.user && !searching && !edit && (overview || tab==='passages') && accountPanel}
      {overview && blank && !edit && <div className={styles.group}>
        <h2>Start with a line you want to remember.</h2>
        <p className="edition-deck">Select a sentence in an essay and choose Save. Bring it back here to add a thought, or keep a question alongside it.</p>
        <Link className={styles.textlink} href="/guide/reading-paths/start-here">Open the first reading path →</Link>
      </div>}
      {overview && noMatch && <p>No entries match this search.</p>}
      {(tab==='passages'||(overview&&quotes.length>0)) && <section className={styles.group}>
        {heading('passages')}
        <PassageImport />
        {share && <SharePassage {...share} close={()=>setShare(undefined)}/>}
        {!quotes.length && <p className="edition-muted">{searching?'No matching passages.':'Select a line in an essay, then choose Save to keep it here.'}</p>}
        {quotes.map(q=><div className={styles.entry} key={q.id}>
          <blockquote>{q.text}</blockquote>
          <div className={styles.actions}>
            <Link href={sourceLink(q)} onClick={()=>rememberPassage(q.slug,q.text)}>{q.title} ↗</Link>
            <button onClick={()=>draft(q)}>Add note</button>
            {q.anchor && <button disabled={!!loading} onClick={()=>shareSaved(q)}>{loading===q.id?'Checking…':'Share'}</button>}
            {confirmRemove('quote:'+q.id,()=>removeIdiom(q.id))}
          </div>
        </div>)}
        <Link href="/idioms" className={styles.textlink}>Open Idiom Archive →</Link>
      </section>}
      {(tab==='notes'||(overview&&entries.length>0)) && <section className={styles.group}>
        {heading('notes')}
        {!entries.length && <p className="edition-muted">{searching?'No matching notes.':'Write a note here or use Research Notes in an essay.'}</p>}
        {entries.map(n=><div key={n.id} className={styles.entry}>
          <h3>{n.title}</h3>
          {n.quote && <blockquote>{n.quote}</blockquote>}
          <p>{n.text}</p>
          <div className={styles.actions}>
            {n.slug && <Link href={'/post/'+n.slug+(n.anchor?'#'+n.anchor:'')}>Open essay ↗</Link>}
            <button onClick={()=>{if(!edit)setEdit(n);else editor.current?.scrollIntoView({block:'center'});}}>Edit</button>
            {confirmRemove(n.id,()=>write(n,true))}
          </div>
        </div>)}
      </section>}
      {(tab==='questions'||(overview&&questions.length>0)) && <section className={styles.group}>
        {heading('questions')}
        {!questions.length && <p className="edition-muted">{searching?'No matching answers.':'Save an answer or ask a question to find it here.'}</p>}
        {questions.map(q=>{
          const saved=state.saved.some(s=>sameAnswer(s,q));
          const sources=new Set(citations(q.content).map(c=>c.href.split(/[?#]/)[0]));
          const related=state.quotes.filter(p=>sources.has('/post/'+p.slug));
          const attached=notes.filter(n=>n.slug && sources.has('/post/'+n.slug));
          const resume=progress.find(p=>sources.has('/post/'+p.slug));
          return <div className={styles.entry} key={(saved?'saved':'recent')+q.ts}>
            <h3><Link href={'/past-questions?'+(saved?'saved':'id')+'='+q.ts}>{q.question} →</Link></h3>
            {(related.length>0||attached.length>0) && <details className="mt-3">
              <summary className="cursor-pointer text-sm py-2">From cited essays · {related.length} saved passages · {attached.length} notes</summary>
              {related.map(p=><Link className="block original-quote my-2" key={p.id} href={sourceLink(p)}>{p.text}</Link>)}
              {attached.map(n=><p className="my-3" key={n.id}>{n.text}</p>)}
            </details>}
            {resume && <Link href={resumeHref(resume)} className="edition-link inline-block py-2">Continue {resume.title} · {resume.percent}% →</Link>}
            <div className={styles.actions}>
              <span className="edition-muted">{saved?'Saved':'Recent'} · {new Date(q.ts).toLocaleDateString()}</span>
              <button onClick={()=>{if(!toggleSavedAnswer(q)) setMessage('Cannot update saved answers in this browser.');}}>{saved?'Unsave':'Save answer'}</button>
            </div></div>;
        })}
        <div className={styles.actions}><Link href="/ask">Ask a question →</Link><Link href="/past-questions">Manage history</Link></div>
      </section>}
      {(tab==='reading'||(overview&&reading.length>0)) && <section className={styles.group}>
        {heading('reading')}
        {!reading.length && <p className="edition-muted">{searching?'No matching essays.':'Your saved and recently opened texts will appear here.'}</p>}
        {reading.map(item=>{
          const pos=progress.find(p=>p.slug===item.slug);
          return <div key={item.slug} className={styles.entry}>
            <h3><Link href={pos?resumeHref(pos):'/post/'+item.slug}>{item.title}</Link></h3>
            <div className={styles.actions}>
              {pos && <Link href={resumeHref(pos)}>Resume at {pos.percent}% →</Link>}
              {'savedAt' in item ? <button onClick={()=>toggle(item)}>Remove from list</button>: <span className="edition-muted">Recently opened</span>}
            </div></div>;
        })}
        <div className={styles.actions}><Link href="/browse">Browse library →</Link><Link href="/reading-list">Reading list and EPUB</Link></div>
      </section>}
      {account?.user && (overview||tab==='passages') && accountPanel}
    </>}

    <div className={styles.actions}>
      <button onClick={()=>exportBook(notebookExport(notes,state.quotes,state.saved,list))}>Download My Study ↓</button>
      <span className="text-sm text-[var(--ink-2)]">Includes saved items and notes. Excludes browsing history.</span>
    </div>
  </>;
}
