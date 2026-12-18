'use client';

import { setCommunityMarks, useCommunityMarks } from '@/lib/community-client';

export default function ShowCommunityMarks({ className = '' }: { className?: string }) {
  const shown = useCommunityMarks();
  return (
    <button type="button" aria-pressed={shown} onClick={() => setCommunityMarks(!shown)} className={'flex w-full items-center justify-between gap-3 ' + className}>
      Popular highlights
      <span>{shown ? 'On' : 'Off'}</span>
    </button>
  );
}
