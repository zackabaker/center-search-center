import a from './concept-cues-a.json';
import b from './concept-cues-b.json';
import c from './concept-cues-c.json';

// Ordered by editorial priority. Each key identifies a specific essay with a
// verified passage, so changing the source order cannot misattach a cue.
export const conceptCues: Record<string, Record<string, string>> = { ...a, ...b, ...c };
