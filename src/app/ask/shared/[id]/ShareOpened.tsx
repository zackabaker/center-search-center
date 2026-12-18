'use client';

import { useEffect, useRef } from 'react';
import { logAction } from '@/lib/log-action';

// Mounted only after a valid share resolves. Do not send the share ID.
export default function ShareOpened({ id }: { id: string }) {
  const last = useRef('');
  useEffect(() => {
    if (last.current !== id) logAction('received');
    last.current = id;
  }, [id]);
  return null;
}
