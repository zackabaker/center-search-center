import Link from 'next/link';
import SceneMark from './SceneMark';
import { explanationHref } from '@/lib/query-shape';

export default function ConceptExplanation({ term, slug }: { term: string; slug?: string }) {
  return (
    <div className="pt-6">
      <Link
        data-search-action="ux:concept-ai" href={explanationHref(term, slug)}
        prefetch={false}
        className="group flex min-h-13 w-full items-center gap-3 rounded-lg bg-[var(--accent)] px-5 py-3 text-[15px] font-semibold text-[var(--background)] transition-colors hover:bg-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] sm:w-fit"
      >
        <SceneMark size={21} center="currentColor" />
        AI explanation of concept
        <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20" className="ml-auto shrink-0 transition-transform group-hover:translate-x-1 sm:ml-5" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M2 10h15m-6-6 6 6-6 6" />
        </svg>
      </Link>
    </div>
  );
}
