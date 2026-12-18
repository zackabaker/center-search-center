'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { PassageImport } from '@/components/AccountSync';
import ContinueStudy from '@/components/ContinueStudy';
import CommunitySettings from '@/components/community/CommunitySettings';
import { useReadingHistory } from '@/hooks/useReadingHistory';
import { useReadingList } from '@/hooks/useReadingList';
import { loadAnnotations, storeAnnotation } from '@/hooks/useAnnotations';
import { fetchAccount, signInUrl, type AccountState } from '@/lib/account-client';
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
  a.download='center-study-commonplace-book.txt';
  a.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1500);
}

export default function Notebook({section}:{section:string}) {
  const tab = Object.hasOwn(tabs,section) ? section : 'overview';
  const [state,setState]=useState<ReturnType<typeof snapshot>>();
  const [account,setAccount]=useState<AccountState>();
  const [query,setQuery]=useState('');
  const [message,setMessage]=useState('');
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
    const events=['storage','pageshow',IDIOMS_EVENT,IDIOMS_EVENT+'-applied',POSITIONS_EVENT,ANSWERS_CHANGED,NOTE_EVENT];
    events.forEach(e=>window.addEventListener(e,refresh));
    return ()=>events.forEach(e=>window.removeEventListener(e,refresh));
  },[]);
  const editId=edit?.id;
  useEffect(()=>{
    if (!editId) return;
    editor.current?.scrollIntoView({block:'center'});
    editor.current?.querySelector('textarea')?.focus({preventScroll:true});
  },[editId]);
  if (!state) return <p role="status">Opening your book…</p>;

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
  const localOnly=!account?.configured;
  const accountPanel=account && <div className={styles.account}>
    <div>
      <h2>{account.user ? 'Your account' : 'Take your passages with you'}</h2>
      <p className="edition-muted">{account.user?'Your saved passages sync across devices.':'Create a free account to sync your saved passages across devices.'}  You choose whether to import passages saved while signed out. Notes, bookmarks and history on this device may be visible to anyone who uses this browser. Signed-in accounts also keep a reading and query history.</p>
    </div>
    {account.user ? <Link className={styles.textlink} href="/profile">Manage profile →</Link> :
      localOnly ? <p className="edition-muted">Sign-in is unavailable in this preview. You can still use the full notebook here.</p> :
      <a className={styles.primary} href={signInUrl(studyHref(tab))}>Continue with Google →</a>}
  </div>;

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
          <Link href="/daily-quote">Daily quote preview</Link>
        </div>
      </section>
      {accountPanel}
      <PassageImport />
      <CommunitySettings />
    </> : <>
      <div className={styles.tools}>
        <input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={overview?'Search your book…':'Search '+tab+'…'} aria-label="Filter your book"/>
        {!edit && <button onClick={()=>draft()}>+ New note</button>}
      </div>
      {edit && <form ref={editor} className={styles.editor} onSubmit={e=>{e.preventDefault();write(edit);}}>
        <p className="edition-label">Private note · This browser</p>
        {edit.quote && <blockquote>{edit.quote}</blockquote>}
        {edit.id.startsWith('essay:') ? <p>{edit.title}</p> :
          <label>Title<input maxLength={220} value={edit.title} placeholder="Optional" onChange={e=>setEdit({...edit,title:e.target.value})}/></label>}
        <label>Note<textarea required value={edit.text} rows={4} onChange={e=>setEdit({...edit,text:e.target.value})}/></label>
        <div className="flex gap-6"><button className={styles.primary} disabled={!edit.text.trim()}>Save note</button>
          <button type="button" onClick={()=>{setEdit(undefined);setMessage('');}}>Cancel</button></div>
      </form>}
      {overview && !searching && <ContinueStudy inBook />}
      {overview && blank && !edit && <div className={styles.group}>
        <h2>Start with a line you want to remember.</h2>
        <p className="edition-deck">Select a sentence in an essay and choose Save. Bring it back here to add a thought, or keep a question alongside it.</p>
        <Link className={styles.textlink} href="/guide/reading-paths/start-here">Open the first reading path →</Link>
      </div>}
      {overview && noMatch && <p>No entries match this search.</p>}
      {(tab==='passages'||(overview&&quotes.length>0)) && <section className={styles.group}>
        {heading('passages')}
        <PassageImport />
        {!quotes.length && <p className="edition-muted">{searching?'No matching passages.':'Select a line in an essay, then choose Save to keep it here.'}</p>}
        {quotes.map(q=><div className={styles.entry} key={q.id}>
          <blockquote>{q.text}</blockquote>
          <div className={styles.actions}>
            <Link href={sourceLink(q)} onClick={()=>rememberPassage(q.slug,q.text)}>{q.title} ↗</Link>
            <button onClick={()=>draft(q)}>Add note</button>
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
          return <div className={styles.entry} key={(saved?'saved':'recent')+q.ts}>
            <h3><Link href={'/past-questions?'+(saved?'saved':'id')+'='+q.ts}>{q.question} →</Link></h3>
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
      {(overview||tab==='passages') && accountPanel}
    </>}

    <div className={styles.actions}>
      <button onClick={()=>exportBook(notebookExport(notes,state.quotes,state.saved,list))}>Download my book ↓</button>
      <span className="text-sm text-[var(--ink-2)]">Includes saved items and notes. Excludes browsing history.</span>
    </div>
  </>;
}
