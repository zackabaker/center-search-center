import { Suspense } from 'react';
import History from './History';

export const metadata = { title: 'Past questions', robots: { index: false, follow: false } };

export default function HistoryPage() {
  return <Suspense><History /></Suspense>;
}
