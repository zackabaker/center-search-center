// Public, client-safe shapes. No access to private reading history or saved text.
export type Sharing = { reading: boolean; highlights: boolean };
export type Preferences = Sharing & { mode: 'local' | 'member' | 'sign-in' | 'disabled' };
export type Reading = { slug: string; title: string; day: string; readers?: number };
export type Highlighted = Required<Omit<Reading, 'day'>> & { anchor: string; text: string };
export type Community = { asOf?: string; readings: Reading[]; highlights: Highlighted[]; preview: boolean };
export type Contribution = { kind: 'reading'; slug: string } | {
  kind: 'highlights'; slug: string; anchor: string; sentence: number; fingerprint: string;
};

export function cleanLine(text: string) {
  return text.replace(/\s+/g, ' ').trim();
}

// Selections with different start/end offsets count towards the same sentence.
// Use the same deterministic split on both sides and reject ambiguous selections.
export function sentences(paragraph: string) {
  return cleanLine(paragraph).split(/(?<=[.!?])\s+(?=[A-Z“"‘(])/);
}

export function selectedSentence(paragraph: string, selected: string) {
  const p = cleanLine(paragraph);
  const text = cleanLine(selected);
  const start = p.indexOf(text);
  if (text.length < 12 || start < 0 || start !== p.lastIndexOf(text)) return;
  let index = -1;
  let best = 0;
  let offset = 0;
  const parts = sentences(p);
  parts.forEach((s, i) => {
    const overlap = Math.min(start + text.length, offset + s.length) - Math.max(start, offset);
    if (overlap > best) {
      best = overlap;
      index = i;
    }
    offset += s.length + 1;
  });
  if (index >= 0 && best >= 12) return { sentence: index, text: parts[index] };
}

export async function fingerprint(sentence: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sentence));
  return Array.from(new Uint8Array(bytes).subarray(0, 12), b => b.toString(16).padStart(2, '0')).join('');
}
