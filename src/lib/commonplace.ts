import { studyKey } from '@/lib/study-sync';
import { answerText, type HistoryItem } from './answer-record';
import type { Idiom } from './idioms';
import type { SavedPost } from '@/hooks/useReadingList';
import type { ReadingPosition } from './reading-position';

export type NotebookNote = { id: string; title: string; text: string; updated: number; slug?: string; quote?: string; anchor?: string };
const notesKey = 'csc-commonplace-v1';
export const latestKey = 'csc-home-recent-hidden';
export const NOTE_EVENT = 'csc-notes-changed';

export function notesOnDevice(): NotebookNote[] {
  try {
    const notes: unknown = JSON.parse(localStorage.getItem(studyKey(notesKey)) ?? '[]');
    return Array.isArray(notes) ? notes.filter(n=>n && typeof n.id==='string' && typeof n.title==='string' && typeof n.text==='string') : [];
  } catch { return []; }
}

export function storeNote(note: NotebookNote, remove=false) {
  try {
    const others = notesOnDevice().filter(n=>n.id!==note.id);
    if (!remove && !note.text.trim()) return false;
    localStorage.setItem(studyKey(notesKey),JSON.stringify(remove ? others : [note,...others]));
    window.dispatchEvent(new Event(NOTE_EVENT));
    return true;
  } catch { return false; }
}

export function matches(query:string, ...fields: (string | undefined)[]) {
  const text = fields.join(' ').toLocaleLowerCase();
  return query.trim().toLocaleLowerCase().split(/\s+/).every(w=>text.includes(w));
}

export function pathContinuation(path: { posts: {slug:string; title:string}[] }, positions: ReadingPosition[]) {
  return path.posts.find(p=>!positions.some(pos=>pos.slug===p.slug && pos.percent===100));
}

// No passive reading history or searches in the export. Include only what
// the reader has deliberately kept, with stable source details in plain text.
export function notebookExport(notes: NotebookNote[], quotes: Idiom[], answers: HistoryItem[], essays: SavedPost[]) {
  const link = (slug:string,anchor?:string|null)=>'https://center.study/post/'+encodeURIComponent(slug)+(anchor?'#'+anchor:'');
  return [
    'My Study · Center Study',
    'NOTES',...notes.map(n=>[n.title,n.quote && '“'+n.quote+'”',n.text,n.slug && link(n.slug,n.anchor)].filter(Boolean).join('\n')),
    'PASSAGES',...quotes.map(q=>'“'+q.text+'”\n'+q.title+'\n'+link(q.slug,q.anchor)),
    'SAVED ANSWERS',...answers.map(a=>(a.studyNote?'Editorial note':'AI answer')+'\n'+answerText(a,'https://center.study')),
    'READING LIST',...essays.map(p=>p.title+'\n'+link(p.slug))
  ].join('\n\n');
}
