'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import styles from './OriginaryScene.module.css';

// Adapted from section IV of the Avalon slides and SceneFigure. Keep eight
// figures throughout so readers see the pecking order become the site mark.
const acts = [
  ['The pecking order', 'Imagine a group around a kill. The dominant animal eats first. Each of the others knows when it can approach.'],
  ['Convergence', 'Now each reaches for the meat because the others do. They converge at once. Rank can no longer keep them apart.'],
  ['The aborted gesture', 'One hand stops short. The others imitate the hesitation. Each can see that the others have stopped, too.'],
  ['The first sign', 'A reach that would have taken the object now points it out. Everyone can repeat that gesture. Here, Gans proposes, language begins.'],
  ['The center', 'The group can attend to the same thing together and put off the fight. The object they refrain from taking becomes their shared center.'],
] as const;

const tree = [[0,-104],[78,-42],[130,44],[65,96],[0,28],[-65,96],[-130,44],[-78,-42]];
const links = [[0,1],[0,7],[7,6],[7,4],[1,4],[1,2],[4,5],[4,3]];
// Round once to avoid platform-dependent trigonometric tails on hydration.
const radial = (i: number, r: number) => [Math.sin(i*Math.PI/4)*r, -Math.cos(i*Math.PI/4)*r].map(n => Math.round(n*100)/100);
const ring = tree.map((_, i) => radial(i, 111));
const rayLength = [0, 89, 46, 70, 0];
const arabic = (i: number) => String(i + 1).padStart(2,'0');

function Plate({ index }: { index: number }) {
  const positions = index === 0 ? tree : ring;
  return (
    <svg viewBox="-195 -150 390 300" role="img" aria-label={acts[index][0] + '. ' + acts[index][1]} className={styles.plate}>
      <g stroke="currentColor" fill="none" opacity=".32" strokeWidth=".7">
        <path d="M-185 0H185M0 -145V145M-180 -125v10m-5 -5h10m355 -5v10m-5 -5h10M-180 115v10m-5 -5h10m355 -5v10m-5 -5h10" />
        <circle r="137" strokeDasharray="1.2 4" />
        <circle r="72" strokeDasharray="1.5 4" />
        {Array.from({length: 48}, (_, i) => <path key={i} transform={'rotate(' + i * 7.5 + ')'} d={i%6===0 ? 'M0 -140v10' : 'M0 -137v4'} />)}
      </g>
      <g stroke="currentColor" fill="none" strokeWidth="1.65" className={styles.transition} opacity={index === 0 ? 1 : 0}>
        {links.map(([a,b]) => <line key={a+'-'+b} x1={tree[a][0]} y1={tree[a][1]} x2={tree[b][0]} y2={tree[b][1]} />)}
      </g>
      <g className={styles.transition} opacity={index === 4 ? 1 : 0} stroke="currentColor" fill="none">
        <circle r="111" strokeWidth="1.5" />
        {ring.map((p, i) => <path key={i} d={'M'+p.join(' ')+' Q0 0 '+ring[(i+2)%8].join(' ')} opacity=".52" strokeWidth=".9"/>)}
      </g>
      {positions.map(([x,y],i)=>
        <g key={i} style={{transform: 'translate('+x+'px,'+y+'px)', transitionDelay: (index===2 ? 0 : i*23)+'ms'}} className={styles.figure}>
          <g transform={'rotate('+i*45+')'}>
            <line y2="1" vectorEffect="non-scaling-stroke" stroke="currentColor" strokeLinecap="round" strokeWidth="2.7"
              style={{transform:'scaleY('+rayLength[index]+')',transitionDelay:(index===2 ? i*87 : 0)+'ms'}} className={styles.reach}/>
            <path d="M-4 65 0 70 4 65" stroke="currentColor" strokeWidth="1.5" fill="none" className={styles.transition} opacity={index===3 ? 1 : 0}/>
          </g>
          <circle r={index===0 ? [14,10,7,6,8,6,7,10][i] : 8.5} fill="currentColor" stroke="var(--background)" strokeWidth="2"/>
        </g>)}
      <g className={styles.transition} opacity={index===0?0:1}>
        <circle r={index===4?15:11} fill="var(--center)" />
        <circle r={index===4?23:30} className={styles.transition} stroke="var(--center)" fill="none" opacity={index>2?1:0} strokeDasharray={index===3?'3 4':'none'} />
        {index===3 && <circle className={styles.signal} r="30" stroke="var(--center)" fill="none" />}
      </g>
    </svg>
  );
}

export default function OriginaryScene({ compact=false }: {compact?: boolean}) {
  const [index,setIndex] = useState(compact ? 4 : 0);
  const [playing,setPlaying] = useState(false);
  const [started,setStarted] = useState(false);
  const select = (step:number) => { setPlaying(false); setStarted(true); setIndex(step); };
  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(() => {
      if (index === acts.length-1) setPlaying(false);
      else setIndex(index+1);
    }, compact ? 4500 : 6200);
    return () => window.clearTimeout(id);
  }, [playing, index, compact]);
  const play = () => {
    if (!playing && index === acts.length-1) setIndex(0);
    setStarted(true);
    setPlaying(!playing);
  };
  return (
    <figure className={compact ? styles.mini : styles.full} aria-label="The originary scene">
      <div className={styles.visual}><Plate index={index} /></div>
      <figcaption className={styles.caption}>
        {!compact && <p className="edition-label">The originary scene &nbsp; / &nbsp; {arabic(index)} of 05</p>}
        <div aria-live={playing ? 'off' : 'polite'} className={styles.explanation}>
          {compact && !started ? <Link href="/begin">The originary scene <span aria-hidden>↗</span></Link> : <>
            <p className={styles.stage}>{acts[index][0]}</p>
            {!compact && <p className={styles.line}>{acts[index][1]}</p>}
          </>}
        </div>
        <div className={styles.controls}>
          <button type="button" className={styles.play} onClick={play} aria-label={playing?'Pause animation':'Play the five stages'}>
            <svg aria-hidden="true" width="12" height="14" viewBox="0 0 12 14" fill="currentColor"><path d={playing ? 'M1 1h3v12H1zm7 0h3v12H8z' : 'M1 1l10 6L1 13Z'}/></svg>
            {!compact && (playing?'Pause':'Play')}
          </button>
          <div className={styles.steps}>
            {acts.map(([name],i)=><button type="button" key={name} aria-label={'Stage '+(i+1)+', '+name} title={name} aria-pressed={index===i} onClick={()=>select(i)}>{compact?'':arabic(i)}</button>)}
          </div>
        </div>
        {!compact && <div className={styles.advance}>
          <button disabled={index===0} onClick={()=>select(index-1)}>← Back</button>
          {index===4 ? <Link href="#introduction">Read on ↓</Link> : <button onClick={()=>select(index+1)}>{acts[index+1][0]} →</button>}
        </div>}
      </figcaption>
    </figure>
  );
}
