import Link from 'next/link';

export default function ConceptsHeader({ active }: { active: 'concepts' | 'topics' }) {
  const tab = (isActive: boolean) =>
    `px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap shrink-0 transition-colors -mb-px ${
      isActive
        ? 'border-gray-900 dark:border-white text-gray-900 dark:text-white'
        : 'border-transparent text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
    }`;

  return (
    <nav aria-label="Browse" className="flex mb-6 border-b border-[var(--hairline)]">
      {(['topics', 'concepts'] as const).map(key => (
        <Link key={key} href={'/' + key} prefetch={false} aria-current={active === key ? 'page' : undefined} className={tab(active === key)}>
          {key === 'topics' ? 'Topics' : 'Concepts'}
        </Link>
      ))}
    </nav>
  );
}
