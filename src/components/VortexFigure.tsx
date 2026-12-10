'use client';

import { useEffect, useRef } from 'react';

// Ve/ortexicality as a moving picture (owner, 2026-12-07; turned over and
// made recursive 2026-12-09). The center is the source at the foot of the
// figure. Rings leave it, widen as they rise and fade out at the top while new
// ones leave the source, so the figure keeps replenishing. Every ring carries
// small centers, and each small center is itself the source of a smaller
// figure of the same kind, whose own centers do the same again: the same
// generation at every size. Motes fall back down the axis to the source.
// Still frame under prefers-reduced-motion.

const ACCENT = '#1f5673';
const RINGS = [5, 3, 2]; // rings per figure, by level
const PERIOD = [16, 8, 5]; // seconds for a ring to travel from source to rim, by level
const CHILD = 0.4; // a small center's own figure, as a share of its parent's reach
const TILT = 0.26;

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
      const foot = h * 0.93;
      const rise = h * 0.58;
      const maxR = Math.min(w * 0.37, h * 0.5);

      // One figure: a source at (x0, y0) sending rings up to radius R over
      // height D. Its small centers call this again, smaller.
      const cone = (x0: number, y0: number, R: number, D: number, level: number, alpha: number, seed: number) => {
        const u = Math.max(0.12, Math.min(1.2, R / 176));
        ctx.strokeStyle = ink;
        ctx.globalAlpha = 0.18 * alpha;
        ctx.lineWidth = Math.max(0.5, u);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0 - R, y0 - D);
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0 + R, y0 - D);
        ctx.stroke();

        type Dot = { x: number; y: number; z: number; p: number; a: number; id: number };
        const dots: Dot[] = [];
        const rings = RINGS[level];
        for (let i = 0; i < rings; i++) {
          const p = (((t + seed * 1.7) / PERIOD[level] + i / rings) % 1 + 1) % 1; // 0 at the source, 1 at the rim
          const r = R * p;
          const y = y0 - D * p;
          const fade = Math.min(1, p * 5) * Math.min(1, (1 - p) * 4) * alpha;
          ctx.globalAlpha = (level === 0 ? 0.6 : 0.5) * fade;
          ctx.strokeStyle = ink;
          ctx.lineWidth = Math.max(0.5, 1.25 * u);
          ctx.beginPath();
          ctx.ellipse(x0, y, Math.max(r, 0.1), Math.max(r * TILT, 0.1), 0, 0, Math.PI * 2);
          ctx.stroke();
          const count = level === 0 ? 3 + (i % 3) : 3;
          const dir = (i + level) % 2 ? -1 : 1;
          for (let k = 0; k < count; k++) {
            const th = dir * t * (0.5 + 0.08 * i + 0.35 * level) + (k / count) * Math.PI * 2 + i + seed;
            dots.push({ x: x0 + r * Math.cos(th), y: y + r * TILT * Math.sin(th), z: Math.sin(th), p, a: fade, id: i * 7 + k });
          }
        }
        // Far side first, so the near side overlaps it.
        dots.sort((a, b) => a.z - b.z);
        for (const d of dots) {
          const near = (d.z + 1) / 2;
          const a = d.a * (0.55 + 0.45 * near);
          const size = CHILD * d.p * (0.85 + 0.15 * near);
          if (level < 2 && R * size > 7) cone(d.x, d.y, R * size, D * size, level + 1, a, seed + d.id + 1);
          ctx.globalAlpha = a;
          ctx.fillStyle = ACCENT;
          ctx.beginPath();
          ctx.arc(d.x, d.y, Math.max(0.9, (2.2 + 4.2 * d.p) * Math.max(u, 0.3) * (0.8 + 0.2 * near)), 0, Math.PI * 2);
          ctx.fill();
        }
      };
      cone(cx, foot, maxR, rise, 0, 1, 0);

      // Motes falling down the axis, back to the source.
      const u0 = Math.max(0.2, Math.min(1.2, w / 420));
      ctx.fillStyle = ink;
      for (let m = 0; m < 6; m++) {
        const q = ((t / 7 + m / 6) % 1 + 1) % 1; // 0 at the rim, 1 at the source
        ctx.globalAlpha = 0.45 * Math.sin(q * Math.PI);
        ctx.beginPath();
        ctx.arc(cx + Math.sin(t * 1.3 + m * 2.1) * 5 * u0 * (1 - q), foot - rise * (1 - q), Math.max(0.6, 1.4 * u0), 0, Math.PI * 2);
        ctx.fill();
      }

      // The center, at the source.
      ctx.globalAlpha = 1;
      ctx.fillStyle = ACCENT;
      ctx.beginPath();
      ctx.arc(cx, foot, (9 + (still ? 0 : 0.8 * Math.sin(t * 1.6))) * u0, 0, Math.PI * 2);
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
      aria-label="The center as a source at the foot of the figure; rings carrying smaller centers rise from it, and each smaller center sends up rings and centers of its own"
      className={`block w-full text-gray-700 dark:text-gray-300 ${className}`}
      style={{ aspectRatio: '4 / 3', ...(color ? { color } : {}) }}
    />
  );
}
