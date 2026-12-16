// A notebook cell, rendered on the server: the cell machine (cell.lucy,
// compiled for the server by @lucy/vite) started with the cell's source,
// and its render(). The browser takes it over (notebook.ts), starting the
// same machine with the same context, read from `data-cell`.
import '../prism.ts';
import { createCell, type CellContextKey } from './cell.lucy';
import { cellContext } from './cell-host.ts';
import { codeHtml, highlight } from './kernel.ts';
import { encodeSource } from '../workbench/codec.ts';

const unescape = (text: string) =>
  text.replace(/&(?:#(\d+)|#x([\da-f]+)|(lt|gt|quot|apos|amp));/gi, (_, decimal: string, hex: string, name: string) =>
    decimal || hex
      ? String.fromCodePoint(parseInt(decimal ?? hex, decimal ? 10 : 16))
      : { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' }[name.toLowerCase()]!,
  );
const attribute = (attributes: string, name: string) => {
  const match = new RegExp(`(?:^|\\s)${name}(?:="([^"]*)")?(?=\\s|$)`).exec(attributes);
  return match ? unescape(match[1] ?? '') : null;
};

// A view can only show text, so the code in each <lucy-code> a machine
// rendered is highlighted here (Lucy: home#18), as the element would in
// the browser (elements.ts), into the <pre> the view gives or a new one,
// marked data-highlighted, so the browser leaves it be. (A <pre>'s last
// newline isn't shown, so the code's own is dropped, but under a
// textarea, where an empty last line has to be.)
export const highlightCodes = (html: string) =>
  html.replace(/<lucy-code([^>]*)>([\s\S]*?)<\/lucy-code>/g, (whole, attributes: string, inside: string) => {
    const code = attribute(attributes, 'code') ?? '';
    const lang = (attribute(attributes, 'lang') ?? 'lucy') as 'lucy' | 'js' | 'ts';
    const name = { lucy: 'lucy', js: 'javascript', ts: 'typescript' }[lang];
    const highlighted = attribute(attributes, 'editor') !== null ? codeHtml(code, lang, true) : highlight(code.replace(/\n$/, ''), lang);
    const preClass = attribute(attributes, 'pre-class');
    if (!inside.includes('<pre')) {
      const label = attribute(attributes, 'label');
      const pre = `<pre class="${`language-${name} ${preClass ?? ''}`.trim()}"${label ? ` data-label="${label.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"` : ''} data-highlighted>`;
      return `<lucy-code${attributes}>${pre}<code class="language-${name}">${highlighted}</code></pre></lucy-code>`;
    }
    const filled = inside
      .replace(/<pre([^>]*)>/, '<pre$1 data-highlighted>')
      .replace(/<code([^>]*)>[\s\S]*?<\/code>/, `<code$1>${highlighted}</code>`);
    return `<lucy-code${attributes}>${filled}</lucy-code>`;
  });

export function renderCell({ lucy, host = '' }: { lucy: string; host?: string }): string {
  const context = cellContext({ lucy, host });
  // On the server the machine has render(), but its declarations are the
  // browser's, and they want every key in the context (Lucy: home#27).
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
  return `<lucy-cell data-cell="${encodeSource({ lucy: context.original, host })}">${highlightCodes(html)}</lucy-cell>`;
}

// The docs' cells come out of Markdown as <lucy-cell data-cell="…"></lucy-cell>
// (src/markdown/cells.ts): render each.
export const renderCells = (page: string) =>
  page.replace(/<lucy-cell data-cell="([^"]*)"><\/lucy-cell>/g, (_, data: string) => {
    const params = new URLSearchParams(data.replace(/&amp;/g, '&'));
    const decode = (text: string | null) => (text ? Buffer.from(text, 'base64url').toString('utf8') : '');
    return renderCell({ lucy: decode(params.get('lucy')), host: decode(params.get('host')) });
  });
