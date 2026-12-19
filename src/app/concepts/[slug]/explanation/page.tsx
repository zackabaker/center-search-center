import { notFound } from 'next/navigation';
import { conceptParams } from '@/data/guide/concept-directory';
import { explanation } from '@/lib/permanent-explanation';
import AnswerSnapshot from '@/app/ask/AnswerSnapshot';

export function generateStaticParams() { return conceptParams(); }
type Props = { params:Promise<{slug:string}> };
export async function generateMetadata({params}:Props) {
  const {slug} = await params;
  const item = explanation(slug);
  if (!item) notFound();
  return {title:item.question,description:item.content.split('\n')[0],
    alternates:{canonical:'https://center.study/concepts/'+slug+'/explanation'}};
}
export default async function ExplanationPage({params}:Props) {
  const {slug} = await params;
  const item = explanation(slug);
  if (!item) notFound();
  return <AnswerSnapshot key={slug} initial={{question:item.question, content:item.content, origin:'prepared', studyNote:true}} />;
}
