import { conceptNotes } from '../data/guide/concept-notes';
import { getConceptArticle, excerpt, type Excerpt } from './concept-article';

// Extra source selections for the four entries with only two linked paragraphs.
const additional: Record<string,[string,string]> = {
  'the-big-scene':['the-big-scene-is-the-anthropological-basis-of-anarchist-ontology-gablog','And that’s when we get The Big Scene firmly installed as the imagined retrieval of the originary scene.'],
  centeredness:['moebius-strip','If we assume the presence of the scene, we maximize the centeredness of the participants at the expense of the scenic center.'],
  reification:['property-and-pedagogy','On the one hand, each property owner defends his own property; but without any shared respect for one another’s property, reified in recognized legal titles, this would just be Hobbes’s war of all against all.'],
  truth:['disciplinarity-and-the-center','The attitude or stance of the participant in the disciplinary space is determined by the assumption that truth is what the inquirers will come to agree upon in the long run.'],
  deferral:['the-generativity-of-deferral','Every time you don’t do something, especially the obvious and easy thing, you multiply the possibilities for doing other things, and imagining the consequences of doing them.'],
};

export function explanation(slug:string) {
  const article = getConceptArticle(slug);
  if (!article) return;
  const {term,essential,passages} = article;
  const note = conceptNotes[slug];
  const extra = additional[slug] && excerpt(...additional[slug]);
  const picks:Excerpt[] = [];
  for (const x of [...essential, extra,...passages]) {
    if (x && !picks.some(y=>y.url===x.url || y.text===x.text)) picks.push(x);
    if (picks.length===3) break;
  }
  if (picks.length<3) throw Error('Check source paragraphs for '+slug);
  const quote = (x:Excerpt) => '> '+x.text+'\n> ['+x.title.replace(/[[\]]/g,'')+']('+x.url+')';
  const content = [note.intro,quote(picks[0]),'## An example',note.example,
    quote(picks[1]),'## Why it matters',note.stakes,quote(picks[2])].join('\n\n');
  return {term, picks, question:'What does “'+term+'” mean in Center Study?',content};
}
