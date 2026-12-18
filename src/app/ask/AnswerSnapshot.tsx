import { PassageProvider } from '@/components/PassageReader';
import AskClient, { type InitialAnswer } from './AskClient';

// A snapshot never starts a generation. Its question and answer become the
// only context if the reader asks a follow-up in the same view.
export default function AnswerSnapshot({ initial }: { initial: InitialAnswer }) {
  return <PassageProvider><AskClient initial={initial} /></PassageProvider>;
}
