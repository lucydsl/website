// The notebook in the browser: every cell on the page (cell.lucy, rendered
// on the server by render.ts) is taken over by its machine, started with
// the context the server rendered it with. A cell compiles once it's near
// the screen (a screen or so away, so its output is there before you
// scroll to it); a page of cells doesn't start them all at once.
//
// The cells are machines the page makes, one by one, where the server put
// them, and not a list a notebook machine holds: a list's machines make
// their own views, in one place, and a machine can't adopt the ones the
// page hydrated (lucydsl/home#28). So "Run all" sends each cell `run` from
// here, where a notebook machine would say `send(cells, run)`.
import { createCell, type CellMachine } from './cell.lucy';
import { cellContext } from './cell-host.ts';
import { decodeHash, type Source } from '../workbench/codec.ts';

export const cells: CellMachine[] = [];

export function startNotebook() {
  const near = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      near.unobserve(entry.target);
      machines.get(entry.target)?.send('near');
    }
  }, { rootMargin: '1200px 0px' });
  const machines = new Map<Element, CellMachine>();
  for (const element of document.querySelectorAll<HTMLElement>('lucy-cell[data-cell]')) {
    const source = decodeHash('#' + element.dataset.cell) as Source;
    const cell = createCell({ context: cellContext(source), hydrate: element }).start();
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
