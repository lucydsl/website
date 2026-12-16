// The workbench in the browser: the machine (workbench.lucy) takes over
// what the server rendered (render.ts), started with the same context.
import { createWorkbench, type WorkbenchContextKey, type WorkbenchInput } from './workbench.lucy';
import { defineElements } from '../notebook/elements.ts';

export function startWorkbench() {
  defineElements();
  for (const element of document.querySelectorAll<HTMLElement>('lucy-workbench[data-context]')) {
    // The declarations want every key the machine assigns (Lucy: home#27).
    const context = JSON.parse(element.dataset.context!) as Record<WorkbenchContextKey, unknown> & WorkbenchInput;
    createWorkbench({ context, hydrate: element }).start();
  }
}
