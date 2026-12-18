// Small client map for in-answer links. The directory includes every primary
// text and must stay on the server. Regenerate after changing terminology:
// node -r tsx/cjs scripts/build-answer-index.ts
import { writeFileSync } from 'node:fs';
import { directory } from '../src/data/guide/concept-directory';

writeFileSync('src/data/answer-terms.json', JSON.stringify(
  Object.fromEntries(directory.map(({ term, slug }) => [slug, term])), null, 2,
) + '\n');
