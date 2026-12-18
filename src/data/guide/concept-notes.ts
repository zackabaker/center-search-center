// Reading aids written for this edition. Keep these separate from the
// archive's words, including in structured citations and quote exports.
import a from './concept-notes-a.json';
import b from './concept-notes-b.json';
import c from './concept-notes-c.json';

export interface ConceptNote {
  intro: string;
  example: string;
  stakes: string;
}

export const conceptNotes: Record<string, ConceptNote> = { ...a, ...b, ...c };
