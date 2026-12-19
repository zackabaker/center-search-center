'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import quotes from '@/data/epigraphs.json';
import { rememberPassage } from '@/lib/idioms';

// Always open on the original Möbius strip quotation. Browsing manually
// stops automatic advance, so a reader can take as long as they like.
export default function RotatingEpigraph() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reading, setReading] = useState(false);
  useEffect(() => {
    if (paused || reading) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const tick = window.setInterval(() => {
      if (!document.hidden && !motion.matches) setIndex(n => (n + 1) % quotes.length);
    }, 16000);
    return () => window.clearInterval(tick);
  }, [paused, reading]);
  function turn(direction: number) {
    setPaused(true);
    setIndex(n => (n + direction + quotes.length) % quotes.length);
  }
  const quote = quotes[index];
  return (
    <figure className="home-quote" onMouseEnter={() => setReading(true)} onMouseLeave={() => setReading(false)}
      onFocus={() => setPaused(true)}>
      <button type="button" aria-label="Previous quote" onClick={() => turn(-1)}>‹</button>
      <blockquote aria-live={paused ? 'polite' : 'off'}>
        <Link key={quote.slug + index} href={'/post/'+quote.slug+'?hl='+quote.anchor+'#'+quote.anchor}
          title={quote.author+' · '+quote.title} onClick={() => rememberPassage(quote.slug,quote.text)}>
          “{quote.text}”
        </Link>
      </blockquote>
      <button type="button" aria-label="Next quote" onClick={() => turn(1)}>›</button>
    </figure>
  );
}
