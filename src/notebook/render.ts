// A notebook cell, rendered on the server: the cell machine (cell.lucy,
// compiled for the server by @lucy/vite) started with the cell's source,
// and its render(). The browser takes it over (notebook.ts), starting the
// same machine with the same context, read from `data-cell`.
//
// A view can only show text, so the highlighted code is put in here, into
// the <lucy-code> that shows the source (Lucy: home#N).
import Prism from 'prismjs';
import '../prism.ts';
import { createCell, type CellContextKey } from './cell.lucy';
import { cellContext } from './cell-host.ts';
import { encodeSource } from '../workbench/codec.ts';

const CODE_END = '</lucy-code>';

export function renderCell({ lucy, host = '' }: { lucy: string; host?: string }): string {
  const context = cellContext({ lucy, host });
  // On the server the machine has render(), but its declarations are the
  // browser's, and they want every key in the context (Lucy: home#N).
  const machine = createCell({ context: context as unknown as Record<CellContextKey, unknown> } as never).start() as unknown as {
    render(): string;
    stop(): void;
  };
  let html: string;
  try {
    html = machine.render();
  } finally {
    machine.stop();
  }
  const code = Prism.highlight(context.original.replace(/\n$/, ''), Prism.languages.lucy, 'lucy');
  const at = html.indexOf(CODE_END);
  html = `${html.slice(0, at)}<pre class="language-lucy cell__pre" data-highlighted><code class="language-lucy">${code}</code></pre>${html.slice(at)}`;
  return `<lucy-cell data-cell="${encodeSource({ lucy: context.original, host })}">${html}</lucy-cell>`;
}

// The docs' cells come out of Markdown as <lucy-cell data-cell="…"></lucy-cell>
// (src/markdown/cells.ts): render each.
export const renderCells = (page: string) =>
  page.replace(/<lucy-cell data-cell="([^"]*)"><\/lucy-cell>/g, (_, data: string) => {
    const params = new URLSearchParams(data.replace(/&amp;/g, '&'));
    const decode = (text: string | null) => (text ? Buffer.from(text, 'base64url').toString('utf8') : '');
    return renderCell({ lucy: decode(params.get('lucy')), host: decode(params.get('host')) });
  });
