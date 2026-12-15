// "Open in the playground" on the docs' Lucy examples: each `lucy` code
// block that compiles as it is (some are fragments of a file) gets a link
// before it to the playground, with its source in the link's hash. The
// compiler checks each one here, when the site is built, so a link never
// opens something that doesn't compile.
import type { HastPluginDefinition } from 'satteri';
import type { Element, ElementContent, Root, RootContent } from 'hast';
import * as liblucy from '@lucy/liblucy';
import { encodeSource } from '../workbench/codec.ts';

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

export const playgroundLinks: HastPluginDefinition = {
  name: 'playground-links',
  after(root, ctx) {
    for (const node of walk(root as Root)) {
      if (node.tagName !== 'pre') continue;
      const classes = ([] as unknown[]).concat(node.properties?.className ?? []);
      if (!classes.includes('language-lucy')) continue;
      const source = textOf(node).replace(/\n$/, '') + '\n';
      if (!compiles(source)) continue;
      ctx.insertBefore(node, {
        type: 'element',
        tagName: 'div',
        properties: { className: ['try-link'] },
        children: [
          {
            type: 'element',
            tagName: 'a',
            properties: { className: ['try-link__link'], href: `playground/#${encodeSource({ lucy: source, host: '' })}` },
            children: [{ type: 'text', value: 'run it in the playground' }],
          },
        ],
      });
    }
  },
};
