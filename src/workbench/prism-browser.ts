// Prism in the browser, for the workbench and the notebook's cells: told
// not to highlight the page by itself (prism-manual.ts, first), with
// TypeScript and Lucy added. One module, so every script that highlights
// shares it, and the languages load after Prism itself.
import './prism-manual.ts';
import Prism from 'prismjs';
import 'prismjs/components/prism-typescript.js';
import { lucy } from '@lucy/prism';

if (!Prism.languages.lucy) lucy(Prism);

export default Prism;
