import type { Metadata } from 'next';
import Notebook from './Notebook';

export const metadata: Metadata = {
  title:'My Study',
  robots:{index:false,follow:false},
};

export default async function StudyPage({searchParams}:{searchParams:Promise<{tab?:string}>}) {
  const {tab} = await searchParams;
  return <main className="edition-page">
    <p className="edition-label">My Study</p>
    <h1 className="edition-title">Commonplace book</h1>
    <Notebook key={tab} section={tab ?? 'overview'} />
  </main>;
}
