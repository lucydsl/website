// The chrome of a notebook cell, as hast: its bar, with the execution
// count that hangs in the gutter, the language, the compile status and a
// link to the playground. Used by the docs' cells (src/markdown/cells.ts);
// src/components/Cell.astro writes the same markup.
import type { Element } from 'hast';

const span = (className: string, text: string, extra: Record<string, unknown> = {}): Element => ({
  type: 'element',
  tagName: 'span',
  properties: { className: [className], ...extra },
  children: [{ type: 'text', value: text }],
});

export function cellBar(playground: string): Element {
  return {
    type: 'element',
    tagName: 'div',
    properties: { className: ['cell__bar'] },
    children: [
      span('cell__count', '[ ]', { ariaHidden: 'true' }),
      span('cell__lang', 'lucy'),
      span('cell__status', '', { ariaLive: 'polite' }),
      {
        type: 'element',
        tagName: 'a',
        properties: { className: ['cell__open'], href: playground },
        children: [{ type: 'text', value: 'playground ↗' }],
      },
    ],
  };
}

export function cellElement(playground: string, host = ''): Element {
  return {
    type: 'element',
    tagName: 'lucy-cell',
    properties: { className: ['cell'], ...(host ? { dataHost: host } : {}) },
    children: [cellBar(playground)],
  };
}
