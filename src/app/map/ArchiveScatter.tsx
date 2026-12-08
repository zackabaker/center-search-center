'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

// The whole archive (view 4): every core text as a point, placed by meaning
// and shaded by year. A year slider and a concept filter; tap a point for its
// title. A way in, not the main event — the lists under it say the same thing.

export type Pt = { s: string; t: string; d: string; y: number | null; x: number; yy: number; read: boolean };
export type ConceptOpt = { id: string; name: string; slugs: string[] };

export default function ArchiveScatter({ points, concepts, y0, y1 }: { points: Pt[]; concepts: ConceptOpt[]; y0: number; y1: number }) {
  const [upTo, setUpTo] = useState(y1);
  const [concept, setConcept] = useState('');
  const [picked, setPicked] = useState<Pt | null>(null);
  const lit = useMemo(() => (concept ? new Set(concepts.find((c) => c.id === concept)?.slugs ?? []) : null), [concept, concepts]);

  const S = 720, H = 460, pad = 18;
  const px = (v: number) => pad + ((v + 1) / 2) * (S - 2 * pad);
  const py = (v: number) => pad + ((v + 1) / 2) * (H - 2 * pad);
  const shade = (y: number | null) => (y === null ? 0.3 : 0.22 + 0.78 * ((y - y0) / Math.max(1, y1 - y0)));
  const shown = points.filter((p) => p.y === null || p.y < upTo + 1);

  return (
    <div>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3 text-sm">
        <label className="flex-1 min-w-[220px]">
          <span className="block text-xs text-gray-500 dark:text-gray-400">Texts up to {upTo} · {shown.length} of {points.length}</span>
          <input type="range" min={y0} max={y1} step={1} value={upTo} onChange={(e) => setUpTo(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </label>
        <label>
          <span className="block text-xs text-gray-500 dark:text-gray-400">Light up a concept</span>
          <select value={concept} onChange={(e) => setConcept(e.target.value)} className="border border-gray-400 dark:border-gray-600 bg-[var(--background)] px-2 py-1.5 max-w-[240px]">
            <option value="">All texts</option>
            {concepts.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.slugs.length})</option>)}
          </select>
        </label>
      </div>
      <svg viewBox={`0 0 ${S} ${H}`} className="mt-3 w-full mx-auto touch-manipulation" role="img" aria-label="Every core text, placed by meaning and shaded by year">
        {shown.map((p) => {
          const on = lit ? lit.has(p.s) : true;
          const sel = picked?.s === p.s;
          return (
            <g key={p.s} onClick={() => setPicked(p)} className="cursor-pointer">
              <title>{`${p.t}${p.d ? ` (${p.d})` : ''}`}</title>
              <circle cx={px(p.x)} cy={py(-p.yy)} r="9" fill="transparent" />
              <circle cx={px(p.x)} cy={py(-p.yy)} r={sel ? 7 : lit && on ? 6 : p.read ? 4.2 : 3.2}
                fill="var(--accent)" fillOpacity={on ? shade(p.y) : 0.07}
                stroke={sel ? 'var(--foreground)' : p.read && on ? 'var(--accent)' : 'none'} strokeWidth={sel ? 2 : 1} />
            </g>
          );
        })}
      </svg>
      <p className="mt-1 flex flex-wrap justify-center gap-x-5 text-xs text-gray-500 dark:text-gray-400">
        <span>paler = earlier ({y0}) · darker = later ({y1})</span>
        <span>ringed = read into the map so far</span>
      </p>
      <p className="mt-3 min-h-[3.2rem] text-center" aria-live="polite">
        {picked ? (
          <>
            <Link href={picked.read ? `/map/text/${picked.s}` : `/post/${picked.s}`} prefetch={false} className="font-serif text-lg font-semibold text-gray-900 dark:text-gray-100 underline decoration-1 underline-offset-4 hover:text-[var(--accent)]">{picked.t}</Link>
            <span className="block text-xs text-gray-500 dark:text-gray-400">{picked.d || 'undated'}{picked.read ? ' · in the map' : ' · not yet read into the map'}</span>
          </>
        ) : (
          <span className="text-sm text-gray-500 dark:text-gray-400">Tap a point for its title.</span>
        )}
      </p>
    </div>
  );
}
