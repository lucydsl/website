// The workbench in the browser: the machine (workbench.lucy) takes over
// what the server rendered (render.ts), started with the same context.
import { createWorkbench } from './workbench.lucy';

export function startWorkbench() {
  for (const element of document.querySelectorAll<HTMLElement>('lucy-workbench[data-context]')) {
    createWorkbench({ context: JSON.parse(element.dataset.context!), hydrate: element }).start();
  }
}
