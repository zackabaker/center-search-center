'use client';

import { useEffect, useState } from 'react';

// The six sections across the top of the essay, with the one being read marked.
export default function EssayNav({ sections }: { sections: { id: string; roman: string; title: string }[] }) {
  const [active, setActive] = useState(sections[0]?.id);
  useEffect(() => {
    const read = () => {
      let cur = sections[0]?.id;
      for (const s of sections) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.4) cur = s.id;
      }
      setActive(cur);
    };
    read();
    window.addEventListener('scroll', read, { passive: true });
    return () => window.removeEventListener('scroll', read);
  }, [sections]);
  return (
    <nav aria-label="Sections" className="z-20 -mx-4 flex gap-x-5 overflow-x-auto border-y border-gray-300 bg-[var(--background)] px-4 py-2.5 text-sm dark:border-gray-700 lg:sticky lg:top-[49px]">
      {sections.map((s) => (
        <a
          key={s.id}
          href={`#${s.id}`}
          aria-current={s.id === active ? 'true' : undefined}
          className={`shrink-0 whitespace-nowrap ${s.id === active ? 'font-semibold text-gray-900 dark:text-gray-100' : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'}`}
        >
          <span className={`mr-1.5 ${s.id === active ? 'text-[var(--accent)]' : ''}`}>{s.roman}</span>{s.title}
        </a>
      ))}
    </nav>
  );
}
