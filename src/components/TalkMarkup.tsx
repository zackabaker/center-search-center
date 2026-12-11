import Link from 'next/link';
import type { ReactNode } from 'react';
import TermLink from '@/components/TermLink';
import type { TalkLink } from '@/lib/talk-edits';

// Renders a talk block from its editable text: *italic*, **bold**, and
// [words](#n) for the block's own numbered links (a concept card, a quoted
// passage, a page), or [words](/path or https://…) for a new link. Blank
// lines in a paragraph block are handled by the caller.

export const TERM_CLASS =
  'underline decoration-dotted decoration-gray-400 dark:decoration-gray-600 hover:decoration-gray-700 dark:hover:decoration-gray-400 transition-colors';
const QUOTE_CLASS =
  'underline decoration-dotted decoration-gray-400 dark:decoration-gray-600 underline-offset-2 hover:decoration-solid hover:decoration-gray-700 dark:hover:decoration-gray-400 transition-colors';
const PLAIN_CLASS = 'underline decoration-1 underline-offset-2 hover:text-gray-600 dark:hover:text-gray-300';

const Arrow = () => <sup className="ml-0.5 text-[11px] text-gray-400 dark:text-gray-500" aria-hidden>&#8599;</sup>;

// A quoted passage linked to its verbatim source in the archive — always
// visibly underlined (dotted) with a small arrow so readers can see it's
// addressable. href lands on the post with the passage highlighted (?q=).
export function Q({ slug, q, children }: { slug: string; q: string; children: ReactNode }) {
  return (
    <Link href={`/post/${slug}?q=${encodeURIComponent(q)}`} className={QUOTE_CLASS} title="Read this passage in its post">
      {children}
      <Arrow />
    </Link>
  );
}

const TOKEN = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g;

function link(words: ReactNode, ref: string, links: TalkLink[], key: number): ReactNode {
  const l: TalkLink | undefined = ref.startsWith('#')
    ? links[Number(ref.slice(1)) - 1]
    : /^https?:\/\//.test(ref) ? { kind: 'a', href: ref, target: '_blank' }
    : ref.startsWith('/') ? { kind: 'link', href: ref }
    : undefined;
  if (!l) return <span key={key}>{words}</span>;
  if (l.kind === 'term' && l.href && l.defKey) {
    return <TermLink key={key} href={l.href} defKey={l.defKey} className={TERM_CLASS} title={l.title}>{words}</TermLink>;
  }
  if (l.kind === 'q' && l.slug && l.q) return <Q key={key} slug={l.slug} q={l.q}>{words}</Q>;
  if (l.kind === 'a' && l.href) {
    return (
      <a key={key} href={l.href} target="_blank" rel="noopener noreferrer" className={l.title ? QUOTE_CLASS : PLAIN_CLASS} title={l.title}>
        {words}
        {l.title && <Arrow />}
      </a>
    );
  }
  if (l.href) return <Link key={key} href={l.href} className={TERM_CLASS} title={l.title}>{words}</Link>;
  return <span key={key}>{words}</span>;
}

export function inline(text: string, links: TalkLink[]): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let k = 0;
  for (const m of text.matchAll(TOKEN)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] !== undefined) out.push(link(inline(m[1], links), m[2], links, k++));
    else if (m[3] !== undefined) out.push(<strong key={k++}>{inline(m[3], links)}</strong>);
    else out.push(<em key={k++}>{inline(m[4], links)}</em>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** A block's text as paragraphs: a blank line starts a new one. */
export const paragraphs = (text: string) => text.split(/\n\s*\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
