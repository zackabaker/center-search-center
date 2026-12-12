'use client';
import { useState } from 'react';
export function FindThread({ items }: { items: { id: string; name: string; n: number }[] }) {
  const [value, set] = useState('');
  const [all, expand] = useState(false);
  const q = value.trim().toLowerCase().replaceAll('-', ' ');
  const hits = items.filter((t) => t.name.toLowerCase().replaceAll('-', ' ').includes(q));
  return (
    <section id="index" className="scroll-mt-20">
      <label className="block text-sm font-semibold" htmlFor="thread">
        Find a concept or idiom
      </label>
      <input
        id="thread"
        type="search"
        className="mt-1 w-full border-b border-[var(--accent)] py-2 text-lg bg-transparent"
        placeholder="Try deferral, debt or succession"
        value={value}
        onChange={(e) => {
          set(e.target.value);
          expand(false);
        }}
      />
      <p aria-live="polite" className="mt-2 text-sm text-[var(--ink-2)]">
        {hits.length
          ? `${hits.length} threads · texts per thread`
          : 'No matching thread. Try fewer words or search the full archive.'}
      </p>
      <ul className="mt-3 grid gap-x-7 sm:grid-cols-2">
        {hits.slice(0, all ? undefined : 10).map((t) => (
          <li key={t.id}>
            <a
              className="flex gap-3 justify-between items-baseline border-b border-[var(--hairline)] py-2 hover:underline text-[var(--accent)]"
              href={`/corpus/${t.id}`}
            >
              <span className="font-serif text-lg">{t.name}</span>
              <span className="text-sm tabular-nums">{t.n}</span>
            </a>
          </li>
        ))}
      </ul>
      {hits.length > 10 && (
        <button className="my-3 underline text-sm cursor-pointer" onClick={() => expand(!all)}>
          {all ? 'Show fewer' : 'Show all matches'}
        </button>
      )}
      {!hits.length && (
        <a href="/search" className="underline">
          Search the archive →
        </a>
      )}
    </section>
  );
}

export function Orbit({ name }: { name?: string }) {
  const [open, toggle] = useState(false);
  return (
    <div className="my-5">
      <button
        aria-expanded={open}
        className="cursor-pointer text-sm font-semibold text-[var(--accent)] border border-current py-2 px-3"
        onClick={() => toggle(!open)}
      >
        {open ? 'Close 3D view ×' : name ? `Trace ${name} in 3D ↗` : 'Open the animated 3D map ↗'}
      </button>
      {open && (
        <iframe
          className="mt-3 w-full h-[max(710px,80svh)] border-0"
          src="/map/orbit/figure"
          title="Concepts through time"
          onLoad={(e) => {
            if (!name) return;
            const doc = e.currentTarget.contentDocument;
            if (!doc) return;
            const select = () => {
              const query = doc.querySelector<HTMLInputElement>('#query');
              if (!query) return;
              query.value = name;
              query.dispatchEvent(new Event('input'));
              const match = Array.from(doc.querySelectorAll<HTMLButtonElement>('#hits button')).find(
                (b) => b.firstElementChild?.textContent === name,
              );
              match?.click();
            };
            if (doc.body.dataset.ready) select();
            else {
              const observer = new MutationObserver(() => {
                if (doc.body.dataset.ready) {
                  observer.disconnect();
                  select();
                }
              });
              observer.observe(doc.body, { attributes: true, attributeFilter: ['data-ready'] });
            }
          }}
        />
      )}
    </div>
  );
}
