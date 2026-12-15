// Cells: every `lucy` code block in the docs that compiles as it is (some
// are fragments of a file) becomes a notebook cell, <lucy-cell>, which the
// browser makes editable and runs (src/notebook/cell.ts). The compiler
// checks each one here, when the site is built, so only blocks that
// compile become cells; the rest stay plain code, labelled as fragments.
// Without JavaScript a cell is its code and a link to the playground.
import type { HastPluginDefinition } from 'satteri';
import type { Element, ElementContent, Root, RootContent } from 'hast';
import * as liblucy from '@lucy/liblucy';
import { encodeSource } from '../workbench/codec.ts';
import { cellElement } from '../notebook/chrome.ts';

await liblucy.ready;

function* walk(node: Root | Element): Generator<Element> {
  for (const child of node.children as RootContent[]) {
    if (child.type === 'element') {
      yield child;
      yield* walk(child);
    }
  }
}

function textOf(node: ElementContent): string {
  if (node.type === 'text') return node.value;
  if (node.type === 'element') return node.children.map(textOf).join('');
  return '';
}

function compiles(source: string): boolean {
  try {
    liblucy.compile(source, 'machine.lucy', { print: false });
    return true;
  } catch {
    return false;
  }
}

export const cells: HastPluginDefinition = {
  name: 'cells',
  after(root, ctx) {
    for (const node of walk(root as Root)) {
      if (node.tagName !== 'pre') continue;
      const classes = ([] as unknown[]).concat(node.properties?.className ?? []);
      if (!classes.includes('language-lucy')) continue;
      const source = textOf(node).replace(/\n$/, '') + '\n';
      if (!compiles(source)) continue;
      ctx.wrapNode(node, cellElement(`playground/#${encodeSource({ lucy: source, host: '' })}`));
    }
  },
};
