// The workbench, rendered on the server: the workbench machine
// (workbench.lucy, compiled for the server by @lucy/vite) started with its
// example compiled, by the same compiler, in Node, so without JavaScript
// it still shows real output. The browser takes it over (start.ts),
// starting the same machine with the same context, from `data-context`.
import '../prism.ts';
import * as liblucy from '@lucy/liblucy';
import { createWorkbench, type WorkbenchServerMachine } from './workbench.lucy';
import { workbenchContext, workbenchHtml } from './workbench-host.ts';
import { exampleById, examples } from './examples.ts';

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

export async function renderWorkbench({ example: id = 'toggle', full = false }: { example?: string; full?: boolean }) {
  const example = exampleById(id) ?? examples[0];
  await liblucy.ready;
  const { js, dts } = liblucy.compile(example.lucy, 'machine.lucy', { print: false });
  const { ts } = liblucy.compile(example.lucy, 'machine.lucy', { print: false, format: 'ts' });
  const context = workbenchContext({ example: example.id, full }, { js, dts, ts: ts ?? '' });
  // On the server the machine has render(), but the module's declarations
  // are the browser's, whose options want `hydrate` (lucydsl/home#27).
  const machine = createWorkbench({ context: { ...context, ...workbenchHtml(context) } } as never).start() as unknown as WorkbenchServerMachine; // lucydsl/home#27
  let html: string;
  try {
    html = machine.render();
  } finally {
    machine.stop();
  }
  return `<lucy-workbench data-context="${escape(JSON.stringify(context))}">${html}</lucy-workbench>`;
}
