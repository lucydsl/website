// A notebook cell in the browser: <lucy-cell>, around a Lucy code block
// (from src/markdown/cells.ts in the docs, or src/components/Cell.astro on
// the home page). When it comes into view it compiles the code with the
// kernel's compiler (src/notebook/kernel.ts) and runs the machine in a
// sandboxed iframe (src/workbench/runner.js). The code is editable: every
// change recompiles and runs again, and is kept in this browser
// (localStorage) until the cell is reset. Under the code are the machine's
// state, the events it takes as buttons, its state diagram (src/notebook/
// graph.ts), its view, a log, what the page supplies it (host.js), and what
// it compiled to.
import { encodeSource } from '../workbench/codec.ts';
import { machineEvents } from '../workbench/events.ts';
import { Diagram, type Graph } from './graph.ts';
import {
  compileLucy,
  compilerLoaded,
  el,
  factoriesOf,
  highlight,
  machineName,
  nextCount,
  parseData,
  runnerFrame,
  type Diagnostic,
} from './kernel.ts';

// Edits are kept per page and per cell, by what the cell first said, so a
// changed example in the docs starts afresh.
function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}

const storage = {
  get(key: string) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string | null) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      // Private browsing, or full: the edit just isn't kept.
    }
  },
};

// The names host.js exports, for its summary.
const exportsOf = (host: string) => [...host.matchAll(/^export\s+(?:async\s+)?(?:const|let|function\*?)\s+([A-Za-z_$][\w$]*)/gm)].map((match) => match[1]);

class Cell extends HTMLElement {
  private original = '';
  private source = '';
  private host = '';
  private key = '';
  private js = '';
  private dts = '';
  private factory = '';
  private frame?: HTMLIFrameElement;
  private diagram?: Diagram;
  private timer = 0;
  private started = false;

  private input!: HTMLTextAreaElement;
  private code!: HTMLElement;
  private count!: HTMLElement;
  private status!: HTMLElement;
  private open!: HTMLAnchorElement | null;
  private reset!: HTMLButtonElement;
  private out!: HTMLElement;
  private state!: HTMLOutputElement;
  private done!: HTMLElement;
  private picker!: HTMLSelectElement;
  private buttons!: HTMLElement;
  private data!: HTMLInputElement;
  private graph!: HTMLElement;
  private stage!: HTMLElement;
  private log!: HTMLOListElement;
  private problems!: HTMLOListElement;
  private compiled!: HTMLDetailsElement;

  connectedCallback() {
    if (this.input) return;
    const pre = this.querySelector('pre')!;
    this.original = (pre.textContent ?? '').replace(/\n$/, '') + '\n';
    this.host = this.dataset.host ?? '';
    this.key = `lucy-cell:${location.pathname}:${hash(this.original)}`;
    this.source = storage.get(this.key) ?? this.original;
    this.count = this.querySelector('.cell__count')!;
    this.status = this.querySelector('.cell__status')!;
    this.open = this.querySelector('.cell__open');
    this.build(pre);
    if (this.source !== this.original) this.paint();
    this.edited();
    this.status.textContent = 'not run yet';

    // Run once the cell is near the screen (a screen or so away, so its
    // output is there before you scroll to it); a page of cells doesn't
    // start them all at once.
    const seen = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        seen.disconnect();
        this.compile();
      }
    }, { rootMargin: '1200px 0px' });
    seen.observe(this);
    addEventListener('message', (event) => this.receive(event));
  }

  // Run it now (the bar's "Run all" does this to every cell).
  runNow() {
    clearTimeout(this.timer);
    this.compile(true);
  }

  // ----- Building ----------------------------------------------------------

  private build(pre: HTMLPreElement) {
    // The editor: a textarea over the highlighted code, the same size, so
    // the code scrolls (sideways, on a phone) as one.
    const code = el('div', 'cell__code');
    const layers = el('div', 'cell__layers');
    pre.classList.add('cell__pre');
    pre.replaceWith(code);
    layers.append(pre);
    const input = el('textarea', 'cell__input');
    input.value = this.source;
    input.spellcheck = false;
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('autocapitalize', 'off');
    input.setAttribute('aria-label', 'Lucy source, editable. Shift+Enter runs it. Once you type, Tab indents; Escape, then Tab, moves on.');
    layers.append(input);
    code.append(layers);
    this.code = pre.querySelector('code') ?? pre;
    this.input = input;
    this.wireEditor();

    // "reset", in the bar, once the cell has been changed.
    this.reset = el('button', 'cell__reset', 'reset');
    this.reset.type = 'button';
    this.reset.hidden = true;
    this.reset.title = 'Put the cell back as it was';
    this.reset.addEventListener('click', () => {
      this.input.value = this.original;
      this.source = this.original;
      this.paint();
      this.edited();
      this.runNow();
      this.input.focus();
    });
    this.status.after(this.reset);

    // The output: the machine, running.
    const out = el('div', 'cell__out');
    out.hidden = true;
    const head = el('div', 'cell__row');
    this.state = el('output', 'cell__state', '–');
    this.done = el('span', 'cell__done', 'final');
    this.done.hidden = true;
    this.picker = el('select', 'cell__select');
    this.picker.hidden = true;
    this.picker.setAttribute('aria-label', 'Machine to run');
    this.picker.addEventListener('change', () => {
      this.factory = this.picker.value;
      this.run();
    });
    const restart = el('button', 'cell__button', 'restart');
    restart.type = 'button';
    restart.addEventListener('click', () => this.run());
    head.append(el('span', 'cell__key', 'state'), this.state, this.done, this.picker, restart);

    const send = el('div', 'cell__row');
    this.buttons = el('span', 'cell__events');
    this.data = el('input', 'cell__data');
    this.data.type = 'text';
    this.data.placeholder = 'data (text or JSON)';
    this.data.spellcheck = false;
    this.data.setAttribute('aria-label', 'Data to send with the event');
    send.append(el('span', 'cell__key', 'send'), this.buttons, this.data);

    this.graph = el('div', 'cell__graph');
    this.graph.hidden = true;
    this.stage = el('div', 'cell__stage');
    this.stage.hidden = true;
    this.log = el('ol', 'cell__log');
    this.log.setAttribute('aria-label', 'What the machine did');

    this.compiled = el('details', 'cell__compiled');
    this.compiled.append(el('summary', 'cell__summary', 'compiled output'));
    this.compiled.addEventListener('toggle', () => this.showCompiled());

    out.append(head, send, this.graph, this.stage, this.log);
    if (exportsOf(this.host).length) out.append(this.hostDetails());
    out.append(this.compiled);
    this.out = out;

    this.problems = el('ol', 'cell__problems');
    this.problems.hidden = true;
    this.append(this.problems, out);
  }

  // What the page hands the machine, in place of an app: its guards,
  // actions and the functions its `use` imports.
  private hostDetails() {
    const details = el('details', 'cell__compiled');
    const names = exportsOf(this.host);
    details.append(el('summary', 'cell__summary', `host.js · ${names.join(', ')}`));
    const pre = el('pre', 'language-javascript cell__output');
    pre.dataset.label = 'host.js';
    const inner = el('code', 'language-javascript');
    inner.innerHTML = highlight(this.host.replace(/\n$/, ''), 'js');
    pre.append(inner);
    details.append(pre);
    return details;
  }

  private wireEditor() {
    const input = this.input;
    input.addEventListener('input', () => {
      this.source = input.value;
      this.paint();
      this.edited();
      clearTimeout(this.timer);
      this.timer = window.setTimeout(() => this.compile(), 300);
    });
    // Tab indents only once you're writing in the cell (you've typed or
    // clicked in it), and not after Escape: tabbing through the page
    // passes over cells without changing them.
    let writing = false;
    input.addEventListener('focus', () => this.classList.add('cell--focused'));
    input.addEventListener('blur', () => {
      writing = false;
      this.classList.remove('cell--focused');
    });
    input.addEventListener('pointerdown', () => {
      writing = true;
    });
    input.addEventListener('keydown', (event) => {
      if (event.key.length === 1 || event.key === 'Backspace' || event.key === 'Delete') writing = true;
      if (event.key === 'Enter' && event.shiftKey) {
        // Shift+Enter runs the cell, as in a notebook.
        event.preventDefault();
        this.runNow();
      } else if (event.key === 'Tab' && !event.shiftKey && writing) {
        event.preventDefault();
        input.setRangeText('  ', input.selectionStart, input.selectionEnd, 'end');
        input.dispatchEvent(new Event('input'));
      } else if (event.key === 'Enter') {
        const before = input.value.slice(0, input.selectionStart);
        const indent = /[^\n]*$/.exec(before)![0].match(/^\s*/)![0];
        const opens = /\{\s*$/.test(before) ? '  ' : '';
        event.preventDefault();
        input.setRangeText('\n' + indent + opens, input.selectionStart, input.selectionEnd, 'end');
        input.dispatchEvent(new Event('input'));
      }
      if (event.key === 'Escape') writing = false;
    });
  }

  private paint() {
    this.code.innerHTML = highlight(this.input.value, 'lucy') + '\n';
    // The textarea is sized by the code under it; keep it from scrolling
    // inside itself.
    this.input.scrollTop = 0;
    this.input.scrollLeft = 0;
  }

  // Keep the edit (or forget it, when it's back to the original), show
  // "reset", and point the playground link at what's in the cell now.
  private edited() {
    const changed = this.source !== this.original;
    storage.set(this.key, changed ? this.source : null);
    this.reset.hidden = !changed;
    this.classList.toggle('cell--edited', changed);
    if (this.open) this.open.href = new URL(`playground/#${encodeSource({ lucy: this.source, host: this.host })}`, document.baseURI).href;
  }

  // ----- Compiling ---------------------------------------------------------

  private async compile(force = false) {
    this.count.textContent = '[*]';
    this.status.textContent = this.started || compilerLoaded() ? 'compiling' : 'loading the compiler';
    try {
      const { js, dts, warnings, took } = await compileLucy(this.source);
      this.status.textContent = `${this.source !== this.original ? 'edited · ' : ''}compiled in ${took} ms`;
      this.classList.remove('cell--error');
      this.showProblems(warnings);
      this.dts = dts;
      if (js !== this.js || force || !this.started) {
        this.js = js;
        if (this.compiled.open) this.showCompiled();
        this.run();
      }
      this.count.textContent = `[${nextCount()}]`;
    } catch (diagnostics) {
      this.count.textContent = '[!]';
      this.status.textContent = 'didn’t compile';
      this.classList.add('cell--error');
      this.showProblems(diagnostics as Diagnostic[]);
    }
    this.started = true;
  }

  private showProblems(diagnostics: Diagnostic[]) {
    this.problems.hidden = diagnostics.length === 0;
    this.problems.replaceChildren(
      ...diagnostics.map((diagnostic) => {
        const item = el('li', `cell__problem cell__problem--${diagnostic.severity}`);
        const where = diagnostic.line > 0 ? `${diagnostic.line}:${diagnostic.column + 1} ` : '';
        item.append(el('span', 'cell__where', where + diagnostic.severity), ' ' + diagnostic.message);
        return item;
      }),
    );
  }

  private showCompiled() {
    if (!this.compiled.open) return;
    const blocks = ([
      ['JavaScript', this.js, 'js'],
      ['.d.ts', this.dts, 'ts'],
    ] as const).map(([label, code, lang]) => {
      const pre = el('pre', `language-${lang === 'js' ? 'javascript' : 'typescript'} cell__output`);
      pre.dataset.label = label;
      const inner = el('code', `language-${lang === 'js' ? 'javascript' : 'typescript'}`);
      inner.innerHTML = highlight(code, lang);
      pre.append(inner);
      return pre;
    });
    const lines = this.js.split('\n').length;
    const summary = this.compiled.querySelector('summary')!;
    summary.textContent = `compiled output · ${lines} lines of JavaScript`;
    this.compiled.replaceChildren(summary, ...blocks);
  }

  // ----- Running -----------------------------------------------------------

  private run() {
    const factories = factoriesOf(this.js);
    if (!factories.includes(this.factory)) this.factory = factories.at(-1) ?? '';
    this.picker.replaceChildren(
      ...factories.map((factory) => new Option(machineName(factory) ?? 'the file’s machine', factory, false, factory === this.factory)),
    );
    this.picker.hidden = factories.length < 2;
    this.out.hidden = !this.factory;
    this.log.replaceChildren();
    this.state.textContent = '–';
    this.stage.hidden = true;
    this.events(machineEvents(this.source, machineName(this.factory)));
    if (!this.factory) return;

    this.frame?.remove();
    this.frame = runnerFrame('The machine’s view', 'cell__frame');
    this.stage.append(this.frame);
  }

  private events(names: string[]) {
    this.buttons.replaceChildren(
      ...names.map((name) => {
        const button = el('button', 'cell__event', name);
        button.type = 'button';
        button.addEventListener('click', () => {
          const data = parseData(this.data.value);
          this.frame?.contentWindow?.postMessage({ type: 'send', event: data === undefined ? { type: name } : { type: name, data } }, '*');
        });
        return button;
      }),
    );
    if (names.length === 0) this.buttons.textContent = 'no events';
    this.data.hidden = names.length === 0;
  }

  private receive(event: MessageEvent) {
    if (!this.frame || event.source !== this.frame.contentWindow || !event.data?.lucyRunner) return;
    const message = event.data;
    switch (message.type) {
      case 'ready':
        this.frame.contentWindow!.postMessage({ type: 'run', js: this.js, host: this.host, factory: this.factory }, '*');
        break;
      case 'started':
        if (message.state === undefined) {
          // A file of declarations, with no states: it compiles, and
          // there's nothing to run.
          this.out.hidden = true;
          this.status.textContent += ' · no states to run';
          break;
        }
        this.stage.hidden = !message.hasView;
        this.show(message);
        this.entry('start', `starts in '${message.state}'`);
        break;
      case 'graph':
        this.drawGraph(message.graph);
        break;
      case 'event': {
        const what = !message.handled
          ? 'isn’t handled here'
          : message.changed
            ? `→ '${message.state}'`
            : 'changed nothing';
        this.entry(message.handled ? 'event' : 'ignored', `${message.event} ${what}`);
        this.show(message);
        break;
      }
      case 'update':
        this.entry('self', `on its own → '${message.state}'`);
        this.show(message);
        break;
      case 'log':
        this.entry(message.kind, message.text);
        break;
      case 'error':
        this.entry('error', message.message);
        break;
      case 'height':
        this.frame.style.height = `${Math.min(message.height, 360)}px`;
        break;
    }
  }

  // The diagram, for a machine with somewhere to go.
  private drawGraph(graph: Graph) {
    const moves = graph.edges.some((edge) => edge.from !== edge.to);
    this.graph.hidden = graph.states.length < 2 || !moves;
    if (this.graph.hidden) {
      this.diagram = undefined;
      this.graph.replaceChildren();
      return;
    }
    this.diagram = new Diagram(graph);
    this.diagram.current(this.state.textContent?.replace(/^'|'$/g, ''));
    this.graph.replaceChildren(this.diagram.element);
  }

  private show({ state, done }: { state: string; done: boolean }) {
    this.state.textContent = `'${state}'`;
    this.done.hidden = !done;
    this.diagram?.current(state);
    this.state.classList.remove('cell__state--changed');
    // Restart the flash that marks a change.
    void this.state.offsetWidth;
    this.state.classList.add('cell__state--changed');
  }

  private entry(kind: string, text: string) {
    const item = el('li', `cell__entry cell__entry--${kind}`, text);
    this.log.append(item);
    while (this.log.children.length > 100) this.log.firstElementChild!.remove();
    this.log.scrollTop = this.log.scrollHeight;
  }
}

export function defineCell() {
  if (!customElements.get('lucy-cell')) customElements.define('lucy-cell', Cell);
}

// "Run all": every cell on the page, now.
export function runAll() {
  for (const cell of document.querySelectorAll<Cell>('lucy-cell')) cell.runNow();
}
