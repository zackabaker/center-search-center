'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { preferences, changePreferences } from '@/lib/community-client';
import type { Preferences, Sharing } from '@/lib/community';

const items = [
  ['reading', 'Essays I read', 'Count a visit after 45 seconds with the essay in view.'],
  ['highlights', 'Passages I save', 'Count the public sentence I select when I save a passage in an essay.'],
] as const;

export default function CommunitySettings() {
  const [prefs, setPrefs] = useState<Preferences>();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    let cancelled = false;
    void preferences().then(p => { if (!cancelled) setPrefs(p); })
      .catch(() => { if (!cancelled) setMessage('Sharing settings are unavailable.'); });
    return () => { cancelled = true; };
  }, []);

  async function change(option: keyof Sharing, value: boolean) {
    if (!prefs || saving) return;
    setSaving(true);
    setMessage('');
    try {
      const saved = await changePreferences({ reading: prefs.reading, highlights: prefs.highlights, [option]: value });
      setPrefs(saved);
      setMessage(saved.reading || saved.highlights ? 'Updated for this browser.' : 'Sharing is off.');
    } catch { setMessage('Could not confirm this change. Check cookies and try again.'); }
    finally { setSaving(false); }
  }

  return (
    <section aria-label="Community sharing" className="text-left">
      <h2 className="font-serif text-2xl font-medium">Anonymous sharing</h2>
      <p className="mt-2 text-sm leading-relaxed text-[var(--ink-2)]">
        Contribute to <Link className="text-[var(--accent)] underline underline-offset-2" href="/community">what others are reading</Link>.
        {' '}Both options start off. Recent titles also appear based on aggregate site statistics. Your name, notes and questions stay private.
      </p>
      {prefs?.mode === 'local' && <p className="mt-3 text-sm text-[var(--accent)]">Local preview only. Contributions stay in this preview server’s memory.</p>}
      {prefs?.mode === 'disabled' && <p className="mt-3 text-sm">Sharing is unavailable on this site.</p>}
      {prefs?.mode === 'sign-in' && <a href="/api/auth/google?next=%2Fmy-study%3Ftab%3Dsettings"
        className="inline-flex min-h-11 items-center text-sm text-[var(--accent)] underline">Sign in to contribute</a>}
      {(prefs?.mode === 'local' || prefs?.mode === 'member') && (
        <>
          <fieldset disabled={saving} className="mt-4 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
            <legend className="sr-only">Contribute anonymously on this browser</legend>
            {items.map(([id, label, hint]) => (
              <label key={id} className="flex cursor-pointer items-start gap-3 py-4 text-sm">
                <input className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]" type="checkbox" checked={prefs[id]}
                  onChange={e => void change(id, e.target.checked)} />
                <span><strong className="font-medium">{label}</strong><span className="mt-1 block leading-relaxed text-[var(--ink-2)]">{hint}</span></span>
              </label>
            ))}
          </fieldset>
          <p className="mt-3 text-sm leading-relaxed text-[var(--ink-2)]">
            Counts appear in groups of at least three, delayed by at least a day. Settings last 90 days in this browser.
            Turning sharing off stops future contributions. Existing anonymous totals expire on their own.
          </p>
        </>
      )}
      <p role="status" className="mt-2 text-sm text-[var(--accent)]">{saving ? 'Saving…' : message}</p>
    </section>
  );
}
