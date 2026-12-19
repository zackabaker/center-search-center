'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import ReturningReaderInvitation from './AccountInvitation';
import { latestKey, pathContinuation } from '@/lib/commonplace';
import { personalPath,pathHref } from '@/lib/path-memory';
import { READING_PATHS } from '@/data/guide/reading-paths';
import { loadPositions, POSITIONS_EVENT, resumeHref, type ReadingPosition } from '@/lib/reading-position';
import { readHistory, ANSWERS_CHANGED, type HistoryItem } from '@/lib/answer-record';

export default function ContinueStudy({inBook=false}:{inBook?:boolean}) {
  const [position,setPosition]=useState<ReadingPosition>();
  const [answer,setAnswer]=useState<HistoryItem>();
  const [next,setNext]=useState<{title:string; slug:string;href:string}>();
  useEffect(()=>{
    const refresh = () => {
      const rows=loadPositions();
      try {
        if(!inBook && localStorage.getItem(latestKey)==='1'){
          setPosition(undefined);setNext(undefined);setAnswer(undefined);return;
        }
        const personal=personalPath();
        const path=personal || READING_PATHS.find(p=>p.slug===localStorage.getItem('csc-reading-path'));
        const next=path && pathContinuation(path,rows);
        const resume=rows.find(p=>p.percent<100);
        const back=personal?'/begin/p/'+personal.id:'/guide/reading-paths/'+localStorage.getItem('csc-reading-path');
        setNext(next && next.slug!==resume?.slug ? {...next,href:pathHref(next,back)} : undefined);
      } catch {}
      setPosition(rows.find(p=>p.percent<100));
      setAnswer(readHistory()[0]);
    };
    const events=['study-refresh','storage','pageshow',POSITIONS_EVENT,ANSWERS_CHANGED];
    refresh();
    events.forEach(event=>window.addEventListener(event,refresh));
    return ()=>events.forEach(event=>window.removeEventListener(event,refresh));
  },[inBook]);
  if (!position && !answer && !next) return null;
  return <aside aria-label="Continue studying" className="continue-study">
    <div className="flex items-baseline justify-between mb-1 gap-3">
      <span className="edition-label">Continue studying</span>
      {!inBook && <Link className="edition-link text-sm" href="/my-study">My Study →</Link>}
    </div>
    {position && <Link className="continue-item" href={resumeHref(position)}>
      <span>{position.title}</span><small>{position.percent}% read</small>
    </Link>}
    {answer && <Link className="continue-item" href={'/past-questions?id='+answer.ts}>
      <span>{answer.question}</span><small>Last question</small>
    </Link>}
    {next && <Link className="continue-item" href={next.href}>
      <span>{next.title}</span><small>Reading path</small>
    </Link>}
    {!inBook && <ReturningReaderInvitation />}
  </aside>;
}
