import { INPUT_KEY } from './session-id';
import { sendTrailEvent } from './log-action';
import { DAY } from './reading-cohorts';
export const stages=['start','answer','source','read','save','again'] as const;
export type Stage=typeof stages[number];
export type Flow='ask'|'prepared';
type Progress={day:number;kind:Flow;time:number;seen:Stage[];sources:string[]};
const active='cs-study-progress',due='cs-study-returns';

// The date and category are the only attribution carried between visits.
// Public article slugs remain in this tab and expire after 30 minutes.
function count(kind:Flow,stage:Stage,day:number) {
  sendTrailEvent('study:'+kind+':'+stage+':'+day,'/');
}
export function progress(stage:Stage,slug='',kind:Flow='ask') {
  try {
    if(!sessionStorage.getItem(INPUT_KEY)||localStorage.getItem('csc-mine')||navigator.webdriver)return;
    const time=Date.now(), day=Math.floor(time/DAY);
    if(stage==='again'){
      const pending:{day:number;kind:Flow}[]=JSON.parse(localStorage.getItem(due)||'[]');
      for(const x of pending)if(x.day<day && day-x.day<=7)count(x.kind,'again',x.day);
      localStorage.setItem(due, JSON.stringify(pending.filter(x=>x.day===day)));
      return;
    }
    const p:Progress=stage==='start'?{day,time,kind,seen:[],sources:[]}:JSON.parse(sessionStorage.getItem(active)||'null');
    if(!p || time-p.time>30*60000)return;
    if(stage==='source'&&p.seen.includes('answer')&&slug&&!p.sources.includes(slug))p.sources.push(slug);
    if(stage==='source'&&!p.sources.length)return;
    if((stage==='read'||stage==='save')&&!p.sources.includes(slug))return;
    if(!p.seen.includes(stage)){
      p.seen.push(stage);
      count(p.kind,stage,p.day);
      if(stage==='read'){
        const pending=JSON.parse(localStorage.getItem(due)||'[]');
        localStorage.setItem(due,JSON.stringify([...pending,{day:p.day,kind:p.kind}].slice(-100)));
      }
    }
    p.time=time;
    sessionStorage.setItem(active,JSON.stringify(p));
  } catch { /* optional metrics */ }
}
export function parseStage(event:unknown,today:number) {
  const m=typeof event==='string' && /^study:(ask|prepared):([a-z]+):(\d{5})$/.exec(event);
  if(!m||!stages.includes(m[2] as Stage))return;
  const gap=today-Number(m[3]);
  if(m[2]==='again'? gap<1||gap>7 : gap<0||gap>1)return;
  return {key:'study:'+m[1]+':'+m[2],day:new Date(Number(m[3])*DAY).toISOString().slice(0,10)};
}
