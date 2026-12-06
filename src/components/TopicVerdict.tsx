'use client';

import { useEffect, useState } from 'react';

// The owner's ✓ / ✗ on a curated topic. Shows nothing to anyone else.
// One shared request per page load for the decisions.

type State = { owner: boolean; dropped: string[]; decisions?: Record<string, 'keep' | 'drop'> };
let pending: Promise<State> | null = null;
export function loadTopicDecisions(): Promise<State> {
  if (!pending) {
    pending = fetch('/api/topics/decision', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { owner: false, dropped: [] }))
      .catch(() => ({ owner: false, dropped: [] }));
  }
  return pending;
}

/** Ids of dropped topics (empty until loaded). */
export function useDroppedTopics(): Set<string> {
  const [dropped, setDropped] = useState<Set<string>>(new Set());
  useEffect(() => {
    let live = true;
    loadTopicDecisions().then((s) => live && setDropped(new Set(s.dropped)));
    return () => { live = false; };
  }, []);
  return dropped;
}

export default function TopicVerdict({ id, className = '' }: { id: string; className?: string }) {
  const [owner, setOwner] = useState(false);
  const [decision, setDecision] = useState<'keep' | 'drop' | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    loadTopicDecisions().then((s) => {
      if (!live) return;
      setOwner(s.owner);
      setDecision(s.decisions?.[id] ?? null);
    });
    return () => { live = false; };
  }, [id]);
  if (!owner) return null;

  async function choose(next: 'keep' | 'drop') {
    const value = decision === next ? null : next; // clicking the chosen one again clears it
    setBusy(true);
    const r = await fetch('/api/topics/decision', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id, decision: value }),
    }).catch(() => null);
    setBusy(false);
    if (r?.ok) setDecision(value);
  }

  const base = 'inline-flex items-center justify-center w-9 h-9 rounded-full border text-lg leading-none disabled:opacity-50';
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button
        type="button"
        disabled={busy}
        onClick={() => choose('keep')}
        aria-pressed={decision === 'keep'}
        title="Keep this topic"
        className={`${base} ${decision === 'keep' ? 'bg-green-600 border-green-600 text-white' : 'border-gray-300 dark:border-gray-600 text-green-700 dark:text-green-400 hover:border-green-600'}`}
      >
        ✓
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => choose('drop')}
        aria-pressed={decision === 'drop'}
        title="Drop this topic"
        className={`${base} ${decision === 'drop' ? 'bg-red-600 border-red-600 text-white' : 'border-gray-300 dark:border-gray-600 text-red-700 dark:text-red-400 hover:border-red-600'}`}
      >
        ✗
      </button>
      {decision && <span className="text-xs text-gray-400">{decision === 'keep' ? 'Kept' : 'Dropped'}</span>}
    </div>
  );
}
