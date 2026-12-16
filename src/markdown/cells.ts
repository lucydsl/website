// Cells: every `lucy` code block in the docs that compiles as it is (some
// are fragments of a file) becomes a notebook cell. The compiler checks
// each one here, when the site is built, so only blocks that compile become
// cells; the rest stay plain code, labelled as fragments.
//
// A cell is a Lucy machine with a view (src/notebook/cell.lucy), which
// this plugin can't render, as it runs outside Vite: it leaves
// <lucy-cell data-cell="…"></lucy-cell> with the source, and the layout
// renders the machine there (src/notebook/render.ts). Without JavaScript a
// cell is its code and a link to the playground.
//
// A ```host block right after a cell is what the page supplies its machine
// (host.js: the guards, actions and imports a stand-in would make
// meaningless). It isn't shown as a block of its own: the cell takes it,
// and shows it under the machine.
import type { HastPluginDefinition } from 'satteri';
import type { Element, ElementContent, Root, RootContent } from 'hast';
import * as liblucy from '@lucy/liblucy';
import { encodeSource } from '../workbench/codec.ts';

await liblucy.ready;

function* walk(node: Root | Element): Generator<[Element, Root | Element]> {
  for (const child of node.children as RootContent[]) {
    if (child.type === 'element') {
      yield [child, node];
      yield* walk(child);
    }
  }
}

const isPre = (node: RootContent | undefined, lang: string): node is Element =>
  node?.type === 'element' &&
  node.tagName === 'pre' &&
  ([] as unknown[]).concat(node.properties?.className ?? []).includes(`language-${lang}`);

// The element after `node` in its parent, past whitespace.
function nextElement(node: Element, parent: Root | Element): RootContent | undefined {
  const siblings = parent.children as RootContent[];
  for (let i = siblings.indexOf(node) + 1; i < siblings.length; i++) {
    const sibling = siblings[i];
    if (sibling.type === 'text' && !sibling.value.trim()) continue;
    return sibling;
  }
  return undefined;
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
    for (const [node, parent] of walk(root as Root)) {
      if (!isPre(node, 'lucy')) continue;
      const source = textOf(node).replace(/\n$/, '') + '\n';
      const next = nextElement(node, parent);
      const host = isPre(next, 'host') ? textOf(next).replace(/\n*$/, '\n') : '';
      if (!compiles(source)) {
        if (host) ctx.report({ message: 'A ```host block follows a Lucy block that doesn’t compile.', node: next, severity: 'warning' });
        continue;
      }
      if (host) ctx.removeNode(next as Element);
      ctx.replaceNode(node, {
        type: 'element',
        tagName: 'lucy-cell',
        properties: { dataCell: encodeSource({ lucy: source, host }) },
        children: [],
      });
    }
  },
};
