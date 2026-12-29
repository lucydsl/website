// The workbench, rendered on the server: the workbench machine
// (workbench.lucy, compiled for the server by @lucy/vite) started with its
// example compiled, by the same compiler, in Node, so without JavaScript
// it still shows real output. The browser takes it over (start.ts),
// starting the same machine with the same context, from `data-context`.
import '../prism.ts';
import * as liblucy from '@lucy/liblucy';
import { createWorkbench } from './workbench.lucy';
import { workbenchContext, workbenchHtml } from './workbench-host.ts';
import { exampleById, examples } from './examples.ts';

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

export async function renderWorkbench({ example: id = 'toggle', full = false }: { example?: string; full?: boolean }) {
  const example = exampleById(id) ?? examples[0];
  await liblucy.ready;
  const { js, dts } = liblucy.compile(example.lucy, 'machine.lucy', { print: false });
  const { ts } = liblucy.compile(example.lucy, 'machine.lucy', { print: false, format: 'ts' });
  const context = workbenchContext({ example: example.id, full }, { js, dts, ts: ts ?? '' });
  // 'ssr': the server's side, so no `hydrate` and a machine with render().
  const machine = createWorkbench<'ssr'>({ context: { ...context, ...workbenchHtml(context) } }).start();
  let html: string;
  try {
    html = machine.render();
  } finally {
    machine.stop();
  }
  return `<lucy-workbench data-context="${escape(JSON.stringify(context))}">${html}</lucy-workbench>`;
}
