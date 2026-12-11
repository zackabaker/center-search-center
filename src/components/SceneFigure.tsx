'use client';

import { useEffect, useRef, useState } from 'react';

// The originary scene as one figure that moves with the reader (prototype,
// 2026-12-10). The paragraphs of the section carry data-stage="0…5"; the
// figure shows the stage of whichever paragraph is being read: the pecking
// order, convergence on the object, the aborted gesture, the first sign,
// deferral, and then the center through history. Captions are the talk's own
// slide text. Under prefers-reduced-motion the figure changes stage without
// easing or idle movement.

export type Stage = { label: string; line: string };
type Era = { name: string; quote: string };

const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const TREE = [[0, -120], [-105, -15], [105, -15], [-175, 100], [0, 100], [175, 100]];
const EDGES = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 4], [2, 5]];

function Glyph({ i }: { i: number }) {
  const ink = 'currentColor';
  const acc = 'var(--accent)';
  const spokes = [0, 1, 2, 3, 4, 5].map((k) => {
    const a = -Math.PI / 2 + (k / 6) * Math.PI * 2;
    return [50 + 38 * Math.cos(a), 50 + 38 * Math.sin(a)];
  });
  return (
    <svg viewBox="0 0 100 100" className="mx-auto w-full max-w-[88px]" fill="none" stroke={ink} strokeWidth={1.6} aria-hidden>
      {(i === 0 || i === 1) && (
        <>
          {spokes.map(([x, y], k) => <g key={k}><line x1="50" y1="50" x2={x} y2={y} /><circle cx={x} cy={y} r="4" fill={ink} stroke="none" /></g>)}
          {i === 0 ? <circle cx="50" cy="50" r="9" fill={acc} stroke="none" /> : <><circle cx="50" cy="50" r="7" fill={ink} stroke="none" /><circle cx="50" cy="50" r="12.5" stroke={acc} strokeWidth={2} /></>}
        </>
      )}
      {i === 2 && (
        <>
          {[20, 50, 80].map((x) => <g key={x}><line x1="50" y1="16" x2={x} y2="66" /><circle cx={x} cy="66" r="4" fill={ink} stroke="none" /></g>)}
          {[10, 20, 30, 40, 50, 60, 70, 80, 90].map((x, k) => <circle key={x} cx={x} cy={k % 3 === 1 ? 86 : 81} r="2" fill={ink} stroke="none" />)}
          <circle cx="50" cy="16" r="4" fill={ink} stroke="none" /><circle cx="50" cy="16" r="9" stroke={acc} strokeWidth={2} />
        </>
      )}
      {i === 3 && (
        <>
          <circle cx="50" cy="50" r="42" /><line x1="8" y1="50" x2="92" y2="50" /><line x1="50" y1="8" x2="50" y2="92" />
          <circle cx="50" cy="50" r="10" fill="var(--background)" stroke={acc} strokeWidth={2} /><circle cx="50" cy="50" r="4.5" fill={ink} stroke="none" />
        </>
      )}
      {i === 4 && [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => (
        <rect key={`${r}${c}`} x={12 + c * 28} y={12 + r * 28} width="20" height="20" {...(r === 1 && c === 1 ? { stroke: acc, strokeDasharray: '4 3', strokeWidth: 2 } : {})} />
      )))}
      {i === 5 && (() => {
        const n = [[18, 22], [84, 16], [8, 54], [92, 58], [24, 86], [72, 90]];
        const l = [[0, 1], [0, 5], [1, 4], [2, 3], [2, 4], [3, 5]];
        return (
          <>
            {l.map(([a, b], k) => <line key={k} x1={n[a][0]} y1={n[a][1]} x2={n[b][0]} y2={n[b][1]} />)}
            {n.map(([x, y], k) => <circle key={k} cx={x} cy={y} r="4" fill={ink} stroke="none" />)}
            <circle cx="50" cy="52" r="8" fill="var(--background)" stroke={acc} strokeWidth={2} />
          </>
        );
      })()}
    </svg>
  );
}

export default function SceneFigure({ stages, eras, scope }: { stages: Stage[]; eras: Era[]; scope: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const target = useRef(0);
  const [stage, setStage] = useState(0);
  const [era, setEra] = useState(0);
  const last = stages.length - 1; // the history stage

  // Which paragraph is being read: the last one whose top has passed 55% of the window.
  useEffect(() => {
    const read = () => {
      const els = document.querySelectorAll<HTMLElement>(`${scope} [data-stage]`);
      const line = window.innerHeight * 0.55;
      let s = 0;
      for (const el of els) if (el.getBoundingClientRect().top < line) s = Number(el.dataset.stage);
      target.current = s;
      setStage(s);
    };
    read();
    window.addEventListener('scroll', read, { passive: true });
    window.addEventListener('resize', read);
    return () => { window.removeEventListener('scroll', read); window.removeEventListener('resize', read); };
  }, [scope]);

  useEffect(() => {
    if (stage !== last) return;
    const id = window.setInterval(() => setEra((e) => (e + 1) % eras.length), 2600);
    return () => window.clearInterval(id);
  }, [stage, last, eras.length]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let s = target.current;
    let raf = 0;
    let prev = 0;
    const draw = (ms: number) => {
      const dt = prev ? Math.min(0.05, (ms - prev) / 1000) : 0;
      prev = ms;
      const goal = Math.min(target.current, last - 1);
      s = still ? goal : s + (goal - s) * Math.min(1, dt * 2.6);
      const t = still ? 0 : ms / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const css = getComputedStyle(canvas);
      const ink = css.color;
      const acc = css.getPropertyValue('--accent').trim() || '#1b4f6e';
      const paper = css.getPropertyValue('--background').trim() || '#fff';
      const cx = w / 2;
      const cy = h / 2;
      const S = Math.min(w / 440, h / 330);
      const seg = (a: number, b: number) => ease((s - a) / (b - a));
      const a01 = seg(0, 1);
      const R = 150 * S;
      // How far each hand reaches toward the object, as a share of the way in.
      const reach = s < 1 ? 0.8 * a01 : s < 2 ? lerp(0.8, 0.4, seg(1, 2)) : s < 3 ? lerp(0.4, 0.52, seg(2, 3)) : lerp(0.52, 0, seg(3, 4));
      const cool = seg(1, 2) * (1 - seg(2, 3)); // hands turn to the accent as they stop
      const pos = TREE.map(([x, y], k) => {
        const th = -Math.PI / 2 + (k / 6) * Math.PI * 2 + 0.5;
        const pull = s < 1.5 ? 1 - 0.06 * a01 * Math.abs(Math.sin(t * 2.2 + k)) * (1 - seg(1, 1.5)) : 1;
        return [lerp(cx + x * S, cx + R * pull * Math.cos(th), a01), lerp(cy + y * S, cy + R * pull * Math.sin(th), a01)];
      });

      ctx.lineCap = 'round';
      ctx.strokeStyle = ink;
      if (a01 < 1) {
        ctx.globalAlpha = (1 - a01) * 0.9;
        ctx.lineWidth = 2.2 * S + 0.6;
        ctx.beginPath();
        for (const [e, f] of EDGES) { ctx.moveTo(pos[e][0], pos[e][1]); ctx.lineTo(pos[f][0], pos[f][1]); }
        ctx.stroke();
      }
      if (reach > 0.01) {
        pos.forEach(([x, y], k) => {
          // The first hand to stop leads; the others follow it.
          const lead = s > 1 && s < 2 ? Math.max(0, seg(1, 2) * 1.6 - k * 0.12) : 1;
          const r = s > 1 && s < 2 ? lerp(0.8, reach, Math.min(1, lead)) : reach;
          ctx.globalAlpha = 0.9;
          ctx.strokeStyle = cool > 0.5 ? acc : ink;
          ctx.lineWidth = lerp(2.6, 1.6, seg(2, 3)) * S + 0.5;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(lerp(x, cx, r), lerp(y, cy, r));
          ctx.stroke();
        });
      }
      const order = [13, 11, 11, 9.5, 9.5, 9.5];
      ctx.fillStyle = ink;
      pos.forEach(([x, y], k) => {
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(x, y, lerp(order[k], 10, a01) * S + 1, 0, Math.PI * 2);
        ctx.fill();
      });
      // The object, then the center.
      if (a01 > 0) {
        const sign = seg(2, 3);
        const held = seg(3, 4);
        ctx.globalAlpha = a01;
        if (sign > 0 && held < 1) {
          ctx.strokeStyle = acc;
          ctx.lineWidth = 2 * S + 0.5;
          ctx.setLineDash([7 * S + 2, 6 * S + 2]);
          ctx.lineDashOffset = -t * 10;
          ctx.globalAlpha = sign * (1 - held);
          ctx.beginPath();
          ctx.arc(cx, cy, 36 * S, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        if (held > 0) {
          ctx.globalAlpha = held;
          ctx.strokeStyle = ink;
          ctx.lineWidth = 1.6 * S + 0.5;
          ctx.beginPath();
          ctx.arc(cx, cy, R, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = a01;
        ctx.beginPath();
        ctx.arc(cx, cy, lerp(15, 20, held) * S + 1, 0, Math.PI * 2);
        ctx.fillStyle = held > 0.5 ? acc : sign > 0.5 ? paper : ink;
        ctx.fill();
        if (sign > 0.5 && held <= 0.5) { ctx.strokeStyle = ink; ctx.lineWidth = 2 * S + 0.5; ctx.stroke(); }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [last]);

  const history = stage === last;
  return (
    <figure className="text-gray-800 dark:text-gray-200">
      <div className="relative aspect-[4/3] w-full">
        <canvas ref={canvasRef} role="img" aria-label={`${stages[stage].label}. ${stages[stage].line}`} className={`absolute inset-0 h-full w-full transition-opacity duration-500 ${history ? 'opacity-0' : 'opacity-100'}`} />
        <div className={`absolute inset-0 grid grid-cols-3 content-center gap-x-3 gap-y-5 transition-opacity duration-500 ${history ? 'opacity-100' : 'pointer-events-none opacity-0'}`} aria-hidden={!history}>
          {eras.map((e, i) => (
            <div key={e.name} className={`text-center transition-opacity duration-500 ${i === era ? 'opacity-100' : 'opacity-35'}`}>
              <Glyph i={i} />
              <p className="mt-1.5 text-[13px] font-semibold leading-tight">{e.name}</p>
            </div>
          ))}
        </div>
      </div>
      <figcaption className="mt-3 min-h-[5.5rem] border-t border-gray-900 pt-2.5 dark:border-gray-200">
        <p className="text-sm font-semibold">
          <span className="mr-2 tabular-nums text-[var(--accent)]">{stage + 1}/{stages.length}</span>
          {stages[stage].label}
        </p>
        <p className="mt-1 text-sm leading-snug text-[var(--ink-2)]">{history ? `${eras[era].name}: “${eras[era].quote}”` : stages[stage].line}</p>
      </figcaption>
    </figure>
  );
}
