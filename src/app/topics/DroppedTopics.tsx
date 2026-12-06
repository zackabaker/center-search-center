'use client';

import { useEffect, useState } from 'react';
import TopicVerdict, { loadTopicDecisions } from '@/components/TopicVerdict';

// Owner only: the dropped topics, so a ✗ can be taken back.
export default function DroppedTopics({ topics }: { topics: { id: string; name: string }[] }) {
  const [owner, setOwner] = useState(false);
  useEffect(() => {
    loadTopicDecisions().then((s) => setOwner(s.owner));
  }, []);
  if (!owner || topics.length === 0) return null;
  return (
    <section className="mt-12">
      <h2 className="text-xs font-mono uppercase tracking-widest text-gray-400 pb-2 border-b border-gray-300 dark:border-gray-600">Dropped</h2>
      {topics.map((t) => (
        <div key={t.id} className="flex items-center gap-4 py-3 border-b border-gray-200 dark:border-gray-700">
          <p className="flex-1 text-gray-500 line-through">{t.name}</p>
          <TopicVerdict id={t.id} className="shrink-0" />
        </div>
      ))}
    </section>
  );
}
