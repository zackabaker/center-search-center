'use client';

import { useEffect, useRef, useState } from 'react';

// The moving figures of the talk laid out as a visual essay (owner-only demo,
// 2026-12-10). One figure per section, sticky beside the text. The section's
// paragraphs carry data-stage="0…n"; the figure shows the stage of whichever
// paragraph is being read and eases between stages. Section IV has its own
// component (SceneFigure). Captions come from the talk's slides and text.
// Under prefers-reduced-motion a figure holds a still frame per stage.

export type Stage = { label: string; line: string };
export type FigureKind = 'disciplines' | 'lineage' | 'firstword' | 'idioms' | 'done';

type Env = {
  ctx: CanvasRenderingContext2D; w: number; h: number; cx: number; cy: number; S: number;
  ink: string; acc: string; paper: string; t: number; s: number;
};

const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x: number) => { const c = clamp(x); return c * c * (3 - 2 * c); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const TAU = Math.PI * 2;
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function tools(e: Env) {
  const { ctx } = e;
  const vis = (k: number) => ease(1 - Math.abs(e.s - k)); // how present stage k is
  const seg = (a: number, b: number) => ease((e.s - a) / (b - a));
  const dot = (x: number, y: number, r: number, color = e.ink, a = 1) => {
    if (a <= 0.01 || r <= 0) return;
    ctx.globalAlpha = a; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  };
  const ring = (x: number, y: number, r: number, color = e.ink, a = 1, width = 1.5, dash?: number[], offset = 0) => {
    if (a <= 0.01 || r <= 0) return;
    ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash ?? []); ctx.lineDashOffset = offset;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  };
  const line = (x1: number, y1: number, x2: number, y2: number, color = e.ink, a = 1, width = 1.5, dash?: number[]) => {
    if (a <= 0.01) return;
    ctx.globalAlpha = a; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.setLineDash(dash ?? []);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
  };
  const box = (x: number, y: number, bw: number, bh: number, color = e.ink, a = 1, width = 1.5, dash?: number[], fill?: string) => {
    if (a <= 0.01) return;
    ctx.globalAlpha = a; ctx.setLineDash(dash ?? []);
    if (fill) { ctx.fillStyle = fill; ctx.fillRect(x - bw / 2, y - bh / 2, bw, bh); }
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.strokeRect(x - bw / 2, y - bh / 2, bw, bh); ctx.setLineDash([]);
  };
  const text = (str: string, x: number, y: number, a = 1, align: CanvasTextAlign = 'center', bold = false, color = e.ink, size = 12.5) => {
    if (a <= 0.01) return;
    ctx.globalAlpha = a; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
    ctx.font = `${bold ? 600 : 400} ${size}px Archivo, "Helvetica Neue", Helvetica, Arial, sans-serif`;
    ctx.fillText(str, x, y);
  };
  // A point moving from a to b and back out, for flows along a line.
  const along = (x1: number, y1: number, x2: number, y2: number, k: number) => [lerp(x1, x2, k), lerp(y1, y2, k)] as const;
  return { vis, seg, dot, ring, line, box, text, along };
}

// I. What is Center Study? — the center; the disciplines closed off; the
// disciplines opened onto one another through the center; the 2×2.
function disciplines(e: Env) {
  const { vis, seg, dot, ring, line, box, text, along } = tools(e);
  const { cx, cy, S, t, ink, acc } = e;
  const v0 = vis(0);
  for (let i = 0; i < 4; i++) {
    const p = ((t / 5 + i / 4) % 1 + 1) % 1;
    ring(cx, cy, 20 * S + p * 150 * S, ink, v0 * 0.5 * (1 - p), 1.2);
  }
  // The three disciplines the talk names.
  const group = seg(0, 1) * (1 - seg(2, 3));
  const open = seg(1, 2);
  const names = ['Sociology', 'Economics', 'Political science'];
  const cells = names.map((_, k) => {
    const a = -Math.PI / 2 + (k / 3) * TAU;
    return [cx + 124 * S * Math.cos(a), cy + 30 * S + 100 * S * Math.sin(a)] as const;
  });
  cells.forEach(([x, y], k) => {
    const bw = 128 * S; const bh = 78 * S;
    box(x, y, bw, bh, ink, group * 0.9, 1.5);
    text(names[k], x, y - bh / 2 - 10, group, 'center', true);
    for (let j = 0; j < 4; j++) {
      const px = x + Math.sin(t * (0.7 + 0.13 * j) + k * 2 + j) * (bw / 2 - 9);
      const py = y + Math.cos(t * (0.9 + 0.11 * j) + k + j * 2) * (bh / 2 - 9);
      dot(px, py, 3.2 * S + 1, ink, group * (1 - 0.6 * open));
    }
    // Opened: each speaks to the center, and through it to the others.
    line(x, y, cx, cy + 30 * S, acc, group * open * 0.9, 1.5);
    for (let j = 0; j < 3; j++) {
      const q = ((t / 2.6 + j / 3 + k * 0.21) % 1 + 1) % 1;
      const out = (j + k) % 2 === 0;
      const [px, py] = along(x, y, cx, cy + 30 * S, out ? q : 1 - q);
      dot(px, py, 3 * S + 1, acc, group * open * Math.sin(q * Math.PI));
    }
  });
  dot(cx, cy + lerp(0, 14 * S, seg(0, 1)), lerp(16, 11, seg(0, 1)) * S + 2, acc, Math.max(v0, group * Math.max(open, 0.0)) + (1 - open) * 0 );

  // The 2×2 of slide 4.
  const v3 = seg(2, 3);
  if (v3 > 0.01) {
    const L = e.w * 0.14; const R = e.w * 0.96; const T = e.h * 0.08; const B = e.h * 0.86;
    line(L, B, L, T, ink, v3, 1.8); line(L, B, R, B, ink, v3, 1.8);
    line(L, (T + B) / 2, R, (T + B) / 2, ink, v3 * 0.3, 1, [5, 5]);
    line((L + R) / 2, T, (L + R) / 2, B, ink, v3 * 0.3, 1, [5, 5]);
    text('Difficulty of learning →', (L + R) / 2, B + 16, v3 * 0.75, 'center', false, ink, 11.5);
    e.ctx.save(); e.ctx.translate(L - 16, (T + B) / 2); e.ctx.rotate(-Math.PI / 2);
    text('Generativity of idioms →', 0, 0, v3 * 0.75, 'center', false, ink, 11.5); e.ctx.restore();
    const pts: [string, number, number][] = [
      ['Political ideology', 0.22, 0.27], ['Programming language', 0.47, 0.1], ['Law school', 0.73, 0.24],
      ['Learning a new language', 0.66, 0.6], ['Center Study', 0.35, 0.93],
    ];
    pts.forEach(([name, fx, fy], i) => {
      const a = ease(v3 * 2 - i * 0.2);
      const x = lerp(L, R, fx); const y = lerp(B, T, fy);
      const cs = name === 'Center Study';
      if (cs) ring(x, y, 9 * S + 3 + ((t * 9) % 16) * S, acc, a * 0.5 * (1 - ((t * 9) % 16) / 16), 1.2);
      dot(x, y, (cs ? 8 : 6) * S + 1.5, cs ? acc : ink, a);
      const right = fx > 0.55;
      text(name, x + (right ? -12 : 12) * (S + 0.3), y, a, right ? 'right' : 'left', cs);
    });
  }
}

// II. The lineage — teacher and student; the scapegoat that leaves no trace;
// the gesture that stops short; the sixty years.
function lineage(e: Env) {
  const { vis, seg, dot, ring, line, text } = tools(e);
  const { cx, cy, S, t, ink, acc, paper } = e;
  const v0 = vis(0);
  const gx = 95 * S;
  line(cx - gx + 26 * S, cy, cx + gx - 30 * S, cy, ink, v0 * 0.8, 1.6);
  line(cx + gx - 30 * S, cy, cx + gx - 40 * S, cy - 7 * S, ink, v0 * 0.8, 1.6);
  line(cx + gx - 30 * S, cy, cx + gx - 40 * S, cy + 7 * S, ink, v0 * 0.8, 1.6);
  dot(cx - gx, cy, 17 * S + 2, ink, v0); dot(cx + gx, cy, 17 * S + 2, acc, v0);
  text('René Girard', cx - gx, cy + 38 * S + 8, v0, 'center', true);
  text('Eric Gans', cx + gx, cy + 38 * S + 8, v0, 'center', true);

  // The group around one of its own (Girard), then around an object (Gans).
  const g = seg(0, 1) * (1 - seg(2, 3));
  const gans = seg(1, 2);
  if (g > 0.01) {
    const R = 130 * S;
    const c = (t % 5) / 5; // one cycle of closing in
    const close = c < 0.45 ? ease(c / 0.45) : c < 0.6 ? 1 : 1 - ease((c - 0.6) / 0.4);
    const inner = lerp(0.2, 0.55, gans); // how far in they get: all the way, or stopped short
    const r = lerp(R, R * inner, close);
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * TAU + 0.3;
      const x = cx + r * Math.cos(a); const y = cy + r * Math.sin(a);
      line(x, y, lerp(x, cx, 0.34), lerp(y, cy, 0.34), gans > 0.5 ? acc : ink, g * gans * close * 0.9, 1.6);
      dot(x, y, 9 * S + 1, ink, g);
    }
    // Girard: the one in the middle is struck and is gone; nothing remains.
    const struck = c > 0.42 && c < 0.95;
    dot(cx, cy, 10 * S + 1, ink, g * (1 - gans) * (struck ? Math.max(0, 1 - (c - 0.42) * 8) : 1));
    // Gans: the object in the middle is left alone, and marked.
    dot(cx, cy, 13 * S + 1, paper, g * gans); ring(cx, cy, 13 * S + 1, ink, g * gans, 1.8);
    ring(cx, cy, 34 * S, acc, g * gans * close, 1.8, [7, 6], -t * 10);
  }

  // 1961 · 1981 · 2001 · 2021 (slide 7).
  const v3 = seg(2, 3);
  if (v3 > 0.01) {
    const rows: [string, string, string][] = [
      ['1961', 'Girard', 'the scapegoat mechanism'], ['1981', 'Gans', 'the originary scene'],
      ['2001', 'Katz', 'the center at the center'], ['2021', 'Adam Katz / Dennis Bouvard', 'Center Study Center'],
    ];
    const x = e.w * 0.2; const T = e.h * 0.12; const B = e.h * 0.88;
    line(x, T, x, lerp(T, B, v3), ink, v3, 1.8);
    rows.forEach(([year, who, what], i) => {
      const y = lerp(T, B, i / 3);
      const a = ease(v3 * 2.2 - i * 0.35);
      dot(x, y, (i === 3 ? 8 : 6) * S + 1.5, i === 3 ? acc : ink, a);
      text(year, x - 14, y, a, 'right', true, i === 3 ? acc : ink, 13);
      text(who, x + 16, y - 8, a, 'left', true);
      text(what, x + 16, y + 9, a * 0.75, 'left', false, ink, 12);
    });
  }
}

// III. The paradox of the first word — the ban; zero to one; and the three
// levels of engagement (dyadic, triadic, collaborative).
function firstword(e: Env) {
  const { vis, seg, dot, ring, line, text } = tools(e);
  const { cx, cy, S, t, ink, acc, paper } = e;
  const v0 = vis(0);
  ring(cx, cy, 62 * S, ink, v0, 2, [8, 7], t * 6);
  dot(cx, cy, 9 * S + 1, acc, v0 * (0.5 + 0.5 * Math.sin(t * 1.4)));
  line(cx - 50 * S, cy + 50 * S, cx + 50 * S, cy - 50 * S, ink, v0, 3);
  text('Paris, 1866', cx, cy + 92 * S + 6, v0, 'center', true);

  // Zero to one, and then everything after.
  const v1 = vis(1);
  if (v1 > 0.01) {
    const x0 = e.w * 0.1; const x1 = e.w * 0.3;
    ring(x0, cy, 12 * S + 2, ink, v1 * 0.8, 1.5, [4, 4]);
    text('0', x0, cy + 30 * S + 6, v1, 'center', true);
    const gap = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.6));
    line(x0 + 20 * S, cy, x1 - 20 * S, cy, acc, v1 * gap, 2, [3, 6]);
    text('?', (x0 + x1) / 2, cy - 16 * S - 4, v1 * gap, 'center', true, acc, 15);
    dot(x1, cy, 10 * S + 1.5, acc, v1);
    text('1', x1, cy + 30 * S + 6, v1, 'center', true);
    const grow = (t % 7) / 7 * 5.2; // levels of signs made from signs
    const span = (e.w * 0.94 - x1) / 4;
    for (let L = 1; L <= 4; L++) {
      const n = 2 ** L;
      const a = clamp(grow - L + 1);
      for (let i = 0; i < n; i++) {
        const y = cy + ((i + 0.5) / n - 0.5) * e.h * 0.82;
        const py = L === 1 ? cy : cy + ((Math.floor(i / 2) + 0.5) / (n / 2) - 0.5) * e.h * 0.82;
        const x = x1 + span * L; const px = x1 + span * (L - 1);
        line(px, py, lerp(px, x, a), lerp(py, y, a), ink, v1 * 0.45 * Math.min(1, a * 3), 1.1);
        dot(x, y, Math.max(1.6, (7 - L * 1.2) * S + 0.8), ink, v1 * ease(a * 2 - 1));
      }
    }
  }

  // Two figures and what they attend to.
  const g = seg(1, 2);
  if (g > 0.01) {
    const tri = seg(2, 3); const col = seg(3, 4);
    const ax = cx - 105 * S; const bx = cx + 105 * S; const by = cy + 70 * S;
    const ox = cx; const oy = cy - 78 * S;
    const pulse = (x1: number, y1: number, x2: number, y2: number, a: number, color: string, phase = 0) => {
      line(x1, y1, x2, y2, color, a * 0.85, 1.6);
      for (let j = 0; j < 2; j++) {
        const q = ((t / 2.2 + j / 2 + phase) % 1 + 1) % 1;
        dot(lerp(x1, x2, q), lerp(y1, y2, q), 3 * S + 1, color, a * Math.sin(q * Math.PI));
      }
    };
    // Dyadic: each attends to the other.
    pulse(ax, by, bx, by, g * (1 - tri), ink);
    pulse(bx, by, ax, by, g * (1 - tri), ink, 0.25);
    // Triadic: each attends to the same thing.
    pulse(ax, by, ox, oy, g * tri, ink);
    pulse(bx, by, ox, oy, g * tri, ink, 0.3);
    // Collaborative: and each knows the other is attending to it.
    if (col > 0.01) {
      const ctx = e.ctx;
      ctx.globalAlpha = g * col * 0.9; ctx.strokeStyle = acc; ctx.lineWidth = 1.8; ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(ax, by); ctx.quadraticCurveTo(cx, by + 58 * S, bx, by); ctx.stroke();
      for (let j = 0; j < 2; j++) {
        const q = ((t / 2.4 + j / 2) % 1 + 1) % 1; const k = j ? 1 - q : q;
        const x = (1 - k) * (1 - k) * ax + 2 * (1 - k) * k * cx + k * k * bx;
        const y = (1 - k) * (1 - k) * by + 2 * (1 - k) * k * (by + 58 * S) + k * k * by;
        dot(x, y, 3.4 * S + 1, acc, g * col * Math.sin(q * Math.PI));
      }
      ring(ox, oy, 24 * S + 2 * Math.sin(t * 2), acc, g * col, 1.8);
    }
    dot(ox, oy, 12 * S + 1.5, col > 0.5 ? acc : paper, g * tri);
    ring(ox, oy, 12 * S + 1.5, col > 0.5 ? acc : ink, g * tri, 1.8);
    dot(ax, by, 15 * S + 2, ink, g); dot(bx, by, 15 * S + 2, ink, g);
  }
}

// V. The idiom laboratory — an idiom going through a network, then five of
// the idioms, each as a small machine.
function idioms(e: Env) {
  const { vis, dot, ring, line, box, along } = tools(e);
  const { cx, cy, S, t, ink, acc, w, h } = e;

  // 0. Idioms that stick, proliferate, and turn into networks.
  const v0 = vis(0);
  if (v0 > 0.01) {
    const N = 16;
    const nodes = Array.from({ length: N }, (_, i) => i === 0
      ? [cx, cy] as const
      : [cx + Math.sqrt(i / N) * w * 0.46 * Math.cos(i * 2.39996), cy + Math.sqrt(i / N) * h * 0.44 * Math.sin(i * 2.39996)] as const);
    const dist = nodes.map(([x, y]) => Math.hypot(x - cx, y - cy));
    const maxd = Math.max(...dist);
    const wave = ((t / 6) % 1) * 1.5; // out and back
    nodes.forEach(([x, y], i) => {
      nodes.forEach(([x2, y2], j) => {
        if (j <= i || Math.hypot(x - x2, y - y2) > w * 0.27) return;
        line(x, y, x2, y2, ink, v0 * 0.25, 1);
        const mid = (dist[i] + dist[j]) / 2 / maxd;
        const near = 1 - Math.min(1, Math.abs(wave - mid) * 5);
        if (near > 0) { const [px, py] = along(x, y, x2, y2, dist[i] < dist[j] ? 1 - near * 0.5 : near * 0.5); dot(px, py, 2.6 * S + 0.8, acc, v0 * near); }
      });
    });
    nodes.forEach(([x, y], i) => {
      const lit = clamp(1 - Math.abs(wave - dist[i] / maxd) * 4);
      dot(x, y, (i === 0 ? 10 : 5.5) * S + 1 + lit * 3 * S, i === 0 || lit > 0.3 ? acc : ink, v0 * (i === 0 ? 1 : 0.55 + 0.45 * lit));
    });
  }

  // 1. Singularized succession in perpetuity: one place, held by one after another.
  const v1 = vis(1);
  if (v1 > 0.01) {
    const gap = 62 * S;
    const step = t / 2.4; const k = Math.floor(step) + ease((step % 1) * 1.8);
    ring(cx, cy, 30 * S, acc, v1, 2);
    line(w * 0.04, cy, w * 0.96, cy, ink, v1 * 0.2, 1, [3, 6]);
    for (let i = -5; i <= 5; i++) {
      const x = cx + (i + (k % 1)) * gap;
      const at = clamp(1 - Math.abs(x - cx) / gap);
      dot(x, cy, (8 + 8 * at) * S + 1, at > 0.6 ? acc : ink, v1 * clamp(1.15 - Math.abs(x - cx) / (w * 0.5)) * (x > cx ? 0.45 + 0.55 * at : 1));
    }
  }

  // 2. No economy, only the debt to the center: everything goes in, and comes back out.
  const v2 = vis(2);
  if (v2 > 0.01) {
    const R = 128 * S;
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * TAU + 0.2; const x = cx + R * Math.cos(a); const y = cy + R * Math.sin(a);
      line(x, y, cx, cy, ink, v2 * 0.22, 1);
      for (let j = 0; j < 2; j++) {
        const q = ((t / 3 + j / 2 + k * 0.137) % 1 + 1) % 1;
        const [ix, iy] = along(x, y, cx, cy, q); dot(ix - 3 * S * Math.sin(a), iy + 3 * S * Math.cos(a), 2.8 * S + 0.8, ink, v2 * Math.sin(q * Math.PI));
        const [ox, oy] = along(cx, cy, x, y, q); dot(ox + 3 * S * Math.sin(a), oy - 3 * S * Math.cos(a), 2.8 * S + 0.8, acc, v2 * Math.sin(q * Math.PI));
      }
      dot(x, y, 8 * S + 1, ink, v2);
    }
    dot(cx, cy, 18 * S + 2 + 1.5 * Math.sin(t * 2), acc, v2);
  }

  // 3. The conversion of assets into data: solid things coming apart into streams.
  const v3 = vis(3);
  if (v3 > 0.01) {
    const left = w * 0.16; const right = w * 0.96;
    for (let r = 0; r < 4; r++) {
      const y = cy + (r - 1.5) * 52 * S;
      const size = 34 * S;
      const breathe = 0.75 + 0.25 * Math.sin(t * 1.2 + r);
      box(left, y, size, size, ink, v3, 1.6, undefined, ink);
      e.ctx.globalAlpha = 1;
      for (let j = 0; j < 14; j++) {
        const q = ((t / 5 + j / 14 + r * 0.19) % 1 + 1) % 1;
        const x = lerp(left + size / 2, right, q);
        const spread = (rnd(j + r * 20) - 0.5) * size * (0.2 + q);
        const sz = lerp(5, 1.6, q) * S + 0.6;
        e.ctx.globalAlpha = v3 * breathe * (1 - q * 0.5); e.ctx.fillStyle = q > 0.35 ? acc : ink;
        e.ctx.fillRect(x - sz, y + spread - sz, sz * 2, sz * 2);
      }
    }
  }

  // 4. The infinite inexhaustibility of pedagogy: each one shown shows two more.
  const v4 = vis(4);
  if (v4 > 0.01) {
    const T = h * 0.1; const B = h * 0.9;
    const grow = ((t / 8) % 1) * 6;
    for (let L = 0; L <= 4; L++) {
      const n = 2 ** L; const y = lerp(T, B, L / 4);
      for (let i = 0; i < n; i++) {
        const x = w * ((i + 0.5) / n);
        const a = clamp(grow - L);
        if (L > 0) {
          const px = w * ((Math.floor(i / 2) + 0.5) / (n / 2)); const py = lerp(T, B, (L - 1) / 4);
          line(px, py, lerp(px, x, a), lerp(py, y, a), ink, v4 * 0.4, 1.1);
          if (a > 0 && a < 1) dot(lerp(px, x, a), lerp(py, y, a), 3 * S + 1, acc, v4);
        }
        dot(x, y, Math.max(2, (9 - L * 1.5) * S + 1), a >= 1 && grow - L < 1.6 ? acc : ink, v4 * ease(a * 2 - 1 + (L === 0 ? 1 : 0)));
      }
    }
  }

  // 5. Language will increasingly approximate programming: sentences setting into structure.
  const v5 = vis(5);
  if (v5 > 0.01) {
    const k = ease((Math.sin(t * 0.7) + 1) / 2 * 1.4 - 0.2);
    const left = w * 0.1; const full = w * 0.8; const rowH = 30 * S;
    const prose = [1, 0.96, 0.9, 0.98, 0.84, 0.5];
    const code: [number, number][] = [[0, 0.46], [1, 0.52], [2, 0.38], [2, 0.3], [1, 0.42], [0, 0.14]];
    for (let r = 0; r < 6; r++) {
      const y = cy + (r - 2.5) * rowH;
      const x = left + lerp(0, code[r][0] * 34 * S, k);
      const len = full * lerp(prose[r], code[r][1], k);
      line(x, y, x + len, y, ink, v5 * 0.85, 7 * S + 2);
      line(x, y, x + Math.min(len, 26 * S), y, acc, v5 * k, 7 * S + 2);
    }
  }
}

// VI. What is to be done? — theories into companies under a center; the
// center punctured in 1649; the order of companies; the six kinds; two
// centers made one; and the line between diagnosis and prescription.
function done(e: Env) {
  const { vis, dot, ring, line, box, text } = tools(e);
  const { cx, cy, S, t, ink, acc, paper, w, h } = e;

  // 0. No theories but in companies; no companies but through sovereignty.
  const v0 = vis(0);
  if (v0 > 0.01) {
    const top = h * 0.14; const row = h * 0.76;
    const xs = [0.14, 0.32, 0.5, 0.68, 0.86].map((f) => w * f);
    dot(cx, top, 13 * S + 2, acc, v0); ring(cx, top, 24 * S, acc, v0 * 0.8, 1.6);
    xs.forEach((x, i) => {
      line(cx, top + 24 * S, x, row - 20 * S, ink, v0 * 0.3, 1.1);
      box(x, row, 36 * S, 36 * S, ink, v0, 1.8);
      for (let j = 0; j < 4; j++) {
        const q = ((t / 4 + j / 4 + i * 0.23) % 1 + 1) % 1;
        const sx = x + (rnd(i * 9 + j) - 0.5) * 120 * S * (1 - q);
        const sy = lerp(h * 0.36 + rnd(i + j * 5) * h * 0.1, row, ease(q));
        dot(sx, sy, lerp(3.4, 1.6, q) * S + 0.8, ink, v0 * Math.min(1, q * 4) * (1 - ease(q * 1.1 - 0.1)) + 0);
      }
    });
  }

  // 1. 1649: the center punctured.
  const v1 = vis(1);
  if (v1 > 0.01) {
    const c = (t % 7) / 7;
    const strike = ease((c - 0.25) / 0.12); const after = ease((c - 0.37) / 0.1);
    const R = 46 * S;
    const ctx = e.ctx;
    ctx.globalAlpha = v1; ctx.strokeStyle = ink; ctx.lineWidth = 2.4; ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(cx, cy - 30 * S, R, Math.PI / 2 + 0.55 * after, Math.PI / 2 - 0.55 * after + TAU); ctx.stroke();
    for (let k = 0; k < 7; k++) {
      const x = w * (0.14 + 0.12 * k); const y = h * 0.86;
      dot(x, y, 7 * S + 1, ink, v1);
      line(x, y - 9 * S, lerp(x, cx, strike * 0.93), lerp(y - 9 * S, cy - 30 * S + R, strike * 0.93), ink, v1 * strike * (1 - ease((c - 0.6) / 0.3)) * 0.8, 1.4);
    }
    dot(cx, cy - 30 * S, 15 * S + 1, after > 0.5 ? paper : ink, v1);
    ring(cx, cy - 30 * S, 15 * S + 1, after > 0.5 ? acc : ink, v1, 2, after > 0.5 ? [5, 4] : undefined);
    text('1649', cx, cy - 30 * S - R - 16, v1 * after, 'center', true, acc, 13);
  }

  // 2. A corporate order: companies, and an empty center.
  const v2 = vis(2);
  if (v2 > 0.01) {
    const g = 62 * S; const sz = 38 * S;
    for (let r = -1; r <= 1; r++) for (let c = -1; c <= 1; c++) {
      const mid = r === 0 && c === 0;
      box(cx + c * g, cy + r * g, sz, sz, mid ? acc : ink, v2, mid ? 2 : 1.7, mid ? [5, 4] : undefined);
    }
    for (let j = 0; j < 8; j++) {
      const q = ((t / 3.2 + j / 8) % 1 + 1) % 1;
      const horiz = j % 2 === 0; const lane = (j % 3) - 1; const dir = j % 4 < 2 ? 1 : -1;
      const along1 = lerp(-g, g, dir > 0 ? q : 1 - q);
      dot(cx + (horiz ? along1 : lane * g), cy + (horiz ? lane * g : along1), 2.6 * S + 0.8, lane === 0 ? acc : ink, v2 * Math.sin(q * Math.PI) * (lane === 0 ? 0.5 : 1));
    }
  }

  // 3. The companies (slide 25).
  const v3 = vis(3);
  if (v3 > 0.01) {
    const names = ['Data security', 'Litigation', 'Judgment', 'Pedagogy', 'Insurance', 'Currency'];
    const now = Math.floor(t / 1.8) % 6;
    box(cx, cy, 30 * S, 30 * S, acc, v3, 2, [5, 4]);
    names.forEach((name, i) => {
      const a = -Math.PI / 2 + (i / 6) * TAU;
      const x = cx + 118 * S * Math.cos(a); const y = cy + 92 * S * Math.sin(a);
      const on = i === now;
      line(cx, cy, x, y, on ? acc : ink, v3 * (on ? 0.8 : 0.2), on ? 1.6 : 1);
      box(x, y, 30 * S, 30 * S, on ? acc : ink, v3, 1.8, undefined, on ? acc : undefined);
      text(name, x, y + (Math.sin(a) < -0.2 ? -26 * S - 6 : 26 * S + 8), v3 * (on ? 1 : 0.7), 'center', on, ink, 11.5);
    });
  }

  // 4. The central bank and the central intelligence turned into a single entity.
  const v4 = vis(4);
  if (v4 > 0.01) {
    const c = (t % 8) / 8; const m = ease((c - 0.2) / 0.35); const hold = ease((c - 0.55) / 0.1);
    const off = lerp(78 * S, 0, m);
    ring(cx - off, cy, 34 * S, ink, v4 * (1 - hold), 2); ring(cx + off, cy, 34 * S, ink, v4 * (1 - hold), 2);
    dot(cx - off, cy, 9 * S + 1, ink, v4 * (1 - hold)); dot(cx + off, cy, 9 * S + 1, ink, v4 * (1 - hold));
    text('Central bank', cx - 78 * S, cy + 58 * S + 6, v4 * (1 - m), 'center', false, ink, 11.5);
    text('Central intelligence', cx + 78 * S, cy - 58 * S - 6, v4 * (1 - m), 'center', false, ink, 11.5);
    dot(cx, cy, 16 * S + 2, acc, v4 * hold); ring(cx, cy, 34 * S, acc, v4 * hold, 2);
    for (let k = 0; k < 10; k++) {
      const a0 = (k / 10) * TAU;
      const fx = cx + (rnd(k) - 0.5) * w * 0.9; const fy = cy + (rnd(k + 30) - 0.5) * h * 0.85;
      const a = a0 + t * 0.5; const ox = cx + 110 * S * Math.cos(a); const oy = cy + 84 * S * Math.sin(a);
      dot(lerp(fx, ox, hold), lerp(fy, oy, hold), 5 * S + 1, ink, v4 * 0.8);
    }
    ring(cx, cy, 0, ink, 0);
  }

  // 5. As close as possible to the boundary between diagnosis and prescription, on the longest timeline imaginable.
  const v5 = vis(5);
  if (v5 > 0.01) {
    const L = w * 0.06; const R = w * 0.96;
    line(L, cy, R, cy, ink, v5 * 0.7, 1.4, [6, 6]);
    line(R, cy, R - 9 * S, cy - 6 * S, ink, v5 * 0.7, 1.4); line(R, cy, R - 9 * S, cy + 6 * S, ink, v5 * 0.7, 1.4);
    text('Prescription', L, cy - 62 * S - 4, v5 * 0.8, 'left', true);
    text('Diagnosis', L, cy + 62 * S + 4, v5 * 0.8, 'left', true);
    const p = (t / 9) % 1;
    const ctx = e.ctx;
    ctx.globalAlpha = v5; ctx.strokeStyle = acc; ctx.lineWidth = 2.2; ctx.setLineDash([]);
    ctx.beginPath();
    let hx = L; let hy = cy;
    for (let i = 0; i <= 120; i++) {
      const q = (i / 120) * p; const x = lerp(L, R, q);
      const y = cy + Math.sin(q * 34) * 13 * S * (0.4 + 0.6 * Math.sin(q * 7 + 1) ** 2);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      hx = x; hy = y;
    }
    ctx.stroke();
    dot(hx, hy, 6 * S + 1.5, acc, v5);
  }
}

const DRAW: Record<FigureKind, (e: Env) => void> = { disciplines, lineage, firstword, idioms, done };

export default function EssayFigure({ kind, stages, scope }: { kind: FigureKind; stages: Stage[]; scope: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const target = useRef(0);
  const [stage, setStage] = useState(0);

  // Which paragraph is being read: the last one whose top has passed 55% of the window.
  useEffect(() => {
    const read = () => {
      const line = window.innerHeight * 0.55;
      let s = 0;
      for (const el of document.querySelectorAll<HTMLElement>(`${scope} [data-stage]`)) {
        if (el.getBoundingClientRect().top < line) s = Number(el.dataset.stage);
      }
      target.current = s;
      setStage(s);
    };
    read();
    window.addEventListener('scroll', read, { passive: true });
    window.addEventListener('resize', read);
    return () => { window.removeEventListener('scroll', read); window.removeEventListener('resize', read); };
  }, [scope]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let s = target.current;
    let raf = 0;
    let prev = 0;
    const frame = (ms: number) => {
      raf = requestAnimationFrame(frame);
      const dt = prev ? Math.min(0.05, (ms - prev) / 1000) : 0;
      prev = ms;
      s = still ? target.current : s + (target.current - s) * Math.min(1, dt * 3);
      const box = canvas.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight) return; // off screen: keep time, skip the drawing
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth; const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const css = getComputedStyle(canvas);
      DRAW[kind]({
        ctx, w, h, cx: w / 2, cy: h / 2, S: Math.min(w / 440, h / 330),
        ink: css.color, acc: css.getPropertyValue('--accent').trim() || '#1b4f6e', paper: css.getPropertyValue('--background').trim() || '#fff',
        t: still ? 1.3 : ms / 1000, s,
      });
      ctx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [kind]);

  const now = stages[Math.min(stage, stages.length - 1)];
  return (
    <figure className="text-gray-800 dark:text-gray-200">
      <canvas ref={canvasRef} role="img" aria-label={`${now.label}. ${now.line}`} className="block aspect-[4/3] w-full" />
      <figcaption className="mt-3 min-h-[5.5rem] border-t border-gray-900 pt-2.5 dark:border-gray-200">
        <p className="text-sm font-semibold">
          <span className="mr-2 tabular-nums text-[var(--accent)]">{Math.min(stage, stages.length - 1) + 1}/{stages.length}</span>
          {now.label}
        </p>
        <p className="mt-1 text-sm leading-snug text-[var(--ink-2)]">{now.line}</p>
      </figcaption>
    </figure>
  );
}
