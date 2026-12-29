// A notebook cell, rendered on the server: the cell machine (cell.lucy,
// compiled for the server by @lucy/vite) started with the cell's source,
// and its render(). The browser takes it over (notebook.ts), starting the
// same machine with the same context, read from `data-cell`.
import '../prism.ts';
import { createCell, type CellServerMachine } from './cell.lucy';
import { cellContext, cellHtml } from './cell-host.ts';
import { encodeSource } from '../workbench/codec.ts';

export function renderCell({ lucy, host = '' }: { lucy: string; host?: string }): string {
  const context = cellContext({ lucy, host });
  // On the server the machine has render(), but the module's declarations
  // are the browser's, whose options want `hydrate` (lucydsl/home#27).
  const machine = createCell({ context: { ...context, ...cellHtml(context) } } as never).start() as unknown as CellServerMachine; // lucydsl/home#27
  let html: string;
  try {
    html = machine.render();
  } finally {
    machine.stop();
  }
  return `<lucy-cell data-cell="${encodeSource({ lucy: context.original, host })}">${html}</lucy-cell>`;
}

// The docs' cells come out of Markdown as <lucy-cell data-cell="…"></lucy-cell>
// (src/markdown/cells.ts), as the Markdown step runs outside Vite and
// can't import a .lucy file: render each.
export const renderCells = (page: string) =>
  page.replace(/<lucy-cell data-cell="([^"]*)"><\/lucy-cell>/g, (_, data: string) => {
    const params = new URLSearchParams(data.replace(/&amp;/g, '&'));
    const decode = (text: string | null) => (text ? Buffer.from(text, 'base64url').toString('utf8') : '');
    return renderCell({ lucy: decode(params.get('lucy')), host: decode(params.get('host')) });
  });
