// The notebook in the browser: every cell on the page (cell.lucy, rendered
// on the server by render.ts) is taken over by its machine, started with
// the context the server rendered it with. A cell compiles once it's near
// the screen (a screen or so away, so its output is there before you
// scroll to it); a page of cells doesn't start them all at once.
//
// The cells are machines the page makes, one by one, where the server put
// them, and not a list a notebook machine holds: a list's machines make
// their own views, in one place (Lucy: home#28). So "Run all" sends each
// cell `run` from here.
import { createCell, type CellContextKey } from './cell.lucy';
import { cellContext } from './cell-host.ts';
import { defineElements } from './elements.ts';
import { decodeHash, type Source } from '../workbench/codec.ts';

type Cell = ReturnType<typeof createCell>;
// The declarations want a context with every key the machine assigns, not
// the few it starts with (Lucy: home#27).
type Context = Record<CellContextKey, unknown>;

export const cells: Cell[] = [];

export function startNotebook() {
  defineElements();
  const near = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      near.unobserve(entry.target);
      machines.get(entry.target)?.send('near');
    }
  }, { rootMargin: '1200px 0px' });
  const machines = new Map<Element, Cell>();
  for (const element of document.querySelectorAll<HTMLElement>('lucy-cell[data-cell]')) {
    const source = decodeHash('#' + element.dataset.cell) as Source;
    const cell = createCell({ context: cellContext(source) as unknown as Context, hydrate: element }).start();
    cell.send('takeOver');
    cells.push(cell);
    machines.set(element, cell);
    near.observe(element);
  }
}

// "Run all": every cell on the page, now.
export function runAll() {
  for (const cell of cells) cell.send('run');
}
