'use client';

import { useEffect, useRef } from 'react';

// Ve/ortexicality as a moving picture (owner, 2026-12-07): the center at the
// vertex of a cone; rings leave it, widen as they descend and fade out at the
// base while new ones leave the top, so the figure keeps replenishing. Each
// ring carries small centers, each with its own circle around it. Motes rise
// back up the axis to the vertex. Still frame under prefers-reduced-motion.

const ACCENT = '#1f5673';
const RINGS = 5;
const PERIOD = 16; // seconds for a ring to travel from vertex to base

export default function VortexFigure({ className = '', color }: { className?: string; color?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let visible = true;

    const draw = (ms: number) => {
      const t = still ? 5.2 : ms / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const ink = getComputedStyle(canvas).color;
      const cx = w / 2;
      const top = h * 0.13;
      const depth = h * 0.7;
      const maxR = Math.min(w * 0.42, h * 0.62);
      const tilt = 0.26;
      const u = Math.max(0.2, Math.min(1.2, w / 420)); // everything scales with the figure

      // Cone sides.
      ctx.strokeStyle = ink;
      ctx.globalAlpha = 0.18;
      ctx.lineWidth = Math.max(0.6, u);
      ctx.beginPath();
      ctx.moveTo(cx, top);
      ctx.lineTo(cx - maxR, top + depth);
      ctx.moveTo(cx, top);
      ctx.lineTo(cx + maxR, top + depth);
      ctx.stroke();

      type Dot = { x: number; y: number; z: number; r: number; a: number; spin: number };
      const dots: Dot[] = [];
      for (let i = 0; i < RINGS; i++) {
        const p = ((t / PERIOD + i / RINGS) % 1 + 1) % 1; // 0 at the vertex, 1 at the base
        const r = maxR * p;
        const y = top + depth * p;
        const fade = Math.min(1, p * 5) * Math.min(1, (1 - p) * 4);
        ctx.globalAlpha = 0.6 * fade;
        ctx.strokeStyle = ink;
        ctx.lineWidth = Math.max(0.7, 1.25 * u);
        ctx.beginPath();
        ctx.ellipse(cx, y, Math.max(r, 0.1), Math.max(r * tilt, 0.1), 0, 0, Math.PI * 2);
        ctx.stroke();
        const count = 3 + (i % 3);
        const dir = i % 2 ? -1 : 1;
        for (let k = 0; k < count; k++) {
          const th = dir * t * (0.5 + 0.08 * i) + (k / count) * Math.PI * 2 + i;
          dots.push({
            x: cx + r * Math.cos(th),
            y: y + r * tilt * Math.sin(th),
            z: Math.sin(th),
            r: (3 + 6 * p) * u,
            a: fade,
            spin: t * 1.4 * dir + k,
          });
        }
      }
      // Far side first, so the near side overlaps it.
      dots.sort((a, b) => a.z - b.z);
      for (const d of dots) {
        const scale = 0.8 + 0.2 * (d.z + 1) / 2;
        const rr = d.r * scale;
        ctx.globalAlpha = d.a * (0.55 + 0.45 * (d.z + 1) / 2);
        // The small center's own circle: three points going round it.
        if (rr > 3 * u) {
          ctx.fillStyle = ink;
          for (let s = 0; s < 3; s++) {
            const a = d.spin + (s / 3) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(d.x + rr * 2.6 * Math.cos(a), d.y + rr * 2.6 * tilt * 1.6 * Math.sin(a), rr * 0.38, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.fillStyle = ACCENT;
        ctx.beginPath();
        ctx.arc(d.x, d.y, rr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Motes rising up the axis, back to the vertex.
      ctx.fillStyle = ink;
      for (let m = 0; m < 6; m++) {
        const q = ((t / 7 + m / 6) % 1 + 1) % 1; // 0 at the base, 1 at the vertex
        ctx.globalAlpha = 0.45 * Math.sin(q * Math.PI);
        ctx.beginPath();
        ctx.arc(cx + Math.sin(t * 1.3 + m * 2.1) * 5 * u * (1 - q), top + depth * (1 - q), Math.max(0.6, 1.4 * u), 0, Math.PI * 2);
        ctx.fill();
      }

      // The center, at the vertex.
      ctx.globalAlpha = 1;
      ctx.fillStyle = ACCENT;
      ctx.beginPath();
      ctx.arc(cx, top, (9 + (still ? 0 : 0.8 * Math.sin(t * 1.6))) * u, 0, Math.PI * 2);
      ctx.fill();

      if (!still && visible) raf = requestAnimationFrame(draw);
    };

    const io = new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was && !still) raf = requestAnimationFrame(draw);
    });
    io.observe(canvas);
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label="A cone with the center at its vertex; rings carrying smaller centers descend from it and are replaced from the top"
      className={`block w-full text-gray-700 dark:text-gray-300 ${className}`}
      style={{ aspectRatio: '4 / 3', ...(color ? { color } : {}) }}
    />
  );
}
