'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
export default function Grade({
  questions,
  systems,
  grades,
}: {
  questions: { id: string; q: string; answer?: string; cited?: boolean }[];
  systems: string[];
  grades: string[];
}) {
  const [id, choose] = useState(questions[0].id);
  const [system, pick] = useState(systems[0]);
  const [status, update] = useState('');
  const q = questions.find((t) => t.id === id)!;
  const router = useRouter();
  return (
    <details className="mt-4 text-sm">
      <summary className="cursor-pointer underline">Review an answer against a primary source</summary>
      <form
        className="mt-3 grid gap-3 [&_select]:w-full [&_select]:p-2 [&_select]:border [&_select]:bg-[var(--background)]"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          update('Saving…');
          try {
            const r = await fetch('/api/analytics/ai-citations', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ...Object.fromEntries(form), id, system, cited: form.has('cited') }),
            });
            if (!r.ok) throw Error();
            update('Review saved.');
            router.refresh();
          } catch {
            update('Could not save. Check the source link and owner session.');
          }
        }}
      >
        <label>
          Question
          <select
            value={id}
            onChange={(e) => {
              choose(e.target.value);
              update('');
            }}
          >
            {questions.map((t) => (
              <option key={t.id} value={t.id}>
                {t.q}
              </option>
            ))}
          </select>
        </label>
        <label>
          System
          <select
            value={system}
            onChange={(e) => {
              pick(e.target.value);
              update('');
            }}
          >
            {systems.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <div key={system + id} className="grid gap-3">
          <label>
            Answer · public prompts only
            <textarea
              name="answer"
              required
              maxLength={4000}
              rows={6}
              defaultValue={system === 'Claude' ? q.answer : ''}
              className="w-full border p-2"
            />
          </label>
          <label>
            <input name="cited" type="checkbox" defaultChecked={system === 'Claude' && q.cited} /> Cited
            center.study
          </label>
          <label>
            Verifying source
            <input
              name="source"
              type="url"
              required
              placeholder="https://center.study/post/…"
              className="block w-full p-2 border"
            />
          </label>
          <label>
            Does the passage support the answer and its attribution?
            <select name="grade" required defaultValue="">
              <option value="" disabled>
                Choose a grade
              </option>
              {grades.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
        </div>
        <button disabled={status === 'Saving…'} className="border py-2 cursor-pointer">
          Save review
        </button>
        <p role="status">{status}</p>
      </form>
    </details>
  );
}
