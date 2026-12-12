'use client';
import { useState } from 'react';

export default function LinkBuilder() {
  const [url, setUrl] = useState('https://center.study/corpus');
  const [tag, setTag] = useState('');
  let link = '';
  try {
    const u = new URL(url, 'https://center.study');
    if (
      u.origin === 'https://center.study' &&
      !u.username &&
      !u.password &&
      /^\/(post|concepts|corpus|topics|guide|begin)(\/[a-z0-9-]+)*$/.test(u.pathname) &&
      /^[a-z0-9-]{1,48}$/.test(tag)
    )
      link = `${u.origin}${u.pathname}?utm_campaign=${tag}`;
  } catch {
    /* incomplete input */
  }
  return (
    <details className="my-3 text-sm">
      <summary className="cursor-pointer underline">Make a campaign link</summary>
      <p className="my-2">
        Use one public tag per placement. Lowercase letters, digits and hyphens only. No personal details.
      </p>
      <label>
        Public text, concept or guide URL
        <input className="block w-full border p-2 mb-2" value={url} onChange={(e) => setUrl(e.target.value)} />
      </label>
      <label>
        Campaign tag
        <input
          className="block w-full border p-2 mb-2"
          maxLength={48}
          placeholder="x-deferral-dec"
          value={tag}
          onChange={(e) => setTag(e.target.value)}
        />
      </label>
      {link ? (
        <input
          className="w-full p-2"
          aria-label="Select tagged link"
          readOnly
          value={link}
          onFocus={(e) => e.target.select()}
        />
      ) : (
        tag && 'Check the address and tag.'
      )}
    </details>
  );
}
