// Teach Prism the Lucy language, and Lucy inside JavaScript tagged
// templates. Both the markdown highlighter and the <Prism> component use
// this one Prism instance.
import Prism from 'prismjs';
import { lucy, lucyTemplate } from '@lucy/prism';

if (!Prism.languages.lucy) {
  lucy(Prism);
  lucyTemplate(Prism);
}

// A ```host block in the docs is a cell's host.js (src/markdown/cells.ts),
// which the cell takes; it's JavaScript.
Prism.languages.host ??= Prism.languages.javascript;
