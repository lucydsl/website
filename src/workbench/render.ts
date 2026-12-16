// The workbench, rendered on the server: the workbench machine
// (workbench.lucy, compiled for the server by @lucy/vite) started with its
// example compiled, by the same compiler, in Node, so without JavaScript
// it still shows real output. The browser takes it over (start.ts),
// starting the same machine with the same context, from `data-context`.
import * as liblucy from '@lucy/liblucy';
import { createWorkbench, type WorkbenchContextKey } from './workbench.lucy';
import { workbenchContext } from './workbench-host.ts';
import { exampleById, examples } from './examples.ts';
import { highlightCodes } from '../notebook/render.ts';

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

export async function renderWorkbench({ example: id = 'toggle', full = false }: { example?: string; full?: boolean }) {
  const example = exampleById(id) ?? examples[0];
  await liblucy.ready;
  const { js, dts } = liblucy.compile(example.lucy, 'machine.lucy', { print: false });
  const { ts } = liblucy.compile(example.lucy, 'machine.lucy', { print: false, format: 'ts' });
  const context = workbenchContext({ example: example.id, full }, { js, dts, ts: ts ?? '' });
  // On the server the machine has render(), but its declarations are the
  // browser's, and they want every key in the context (Lucy: home#27).
  const machine = createWorkbench({ context: context as unknown as Record<WorkbenchContextKey, unknown> } as never).start() as unknown as {
    render(): string;
    stop(): void;
  };
  let html: string;
  try {
    html = machine.render();
  } finally {
    machine.stop();
  }
  // A textarea's value={…} is rendered as an attribute, which a textarea
  // doesn't show: it's put inside, as its text (Lucy: home#22).
  html = html.replace(/<textarea([^>]*?) value="([^"]*)"([^>]*)><\/textarea>/g, '<textarea$1$3>$2</textarea>');
  return `<lucy-workbench data-context="${escape(JSON.stringify(context))}">${highlightCodes(html)}</lucy-workbench>`;
}
