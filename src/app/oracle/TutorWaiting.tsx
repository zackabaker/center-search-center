'use client';

import { useEffect, useState } from 'react';
import SceneMark from '@/components/SceneMark';

// Use the actual retrieval signal, never a timer to guess how far the model
// got. Keep the same compact line when the first paragraph starts streaming.
export default function TutorWaiting({ found, writing }: { found: number; writing: boolean }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const task = window.setInterval(() => setSeconds(Math.floor((performance.now() - start) / 1000)), 1000);
    return () => window.clearInterval(task);
  }, []);
  return (
    <span className="inline-flex items-center gap-2" aria-hidden>
      <SceneMark size={20} spin speed={3} className="shrink-0 text-[var(--accent)]" />
      {writing ? 'Writing your answer…' : found ? `Reading ${found} ${found === 1 ? 'text' : 'texts'}…` : 'Searching the archive…'}
      {seconds >= 5 && <span className="tabular-nums">{seconds}s</span>}
    </span>
  );
}
