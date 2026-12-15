// A notebook cell in the browser: <lucy-cell>, around a Lucy code block
// (from src/markdown/cells.ts in the docs, or src/components/Cell.astro on
// the home page). When it comes into view it loads the compiler (the same
// one lucyc is, built to WebAssembly in @lucy/liblucy), compiles the code
// and runs the machine in a sandboxed iframe (src/workbench/runner.js).
// The code is editable: every change recompiles and runs again, and the
// output under it shows the machine's state, the events it takes as
// buttons, its view, a log, and what it compiled to.
import Prism from '../workbench/prism-browser.ts';
import runnerSource from '../workbench/runner.js?raw';
import { machineEvents } from '../workbench/events.ts';

type Liblucy = typeof import('@lucy/liblucy');
interface Diagnostic {
  severity: 'error' | 'warning';
  message: string;
  line: number;
  column: number;
}

let compiler: Promise<Liblucy> | undefined;
function loadCompiler(): Promise<Liblucy> {
  compiler ??= import('@lucy/liblucy').then(async (lib) => {
    await lib.ready;
    return lib;
  });
  return compiler;
}

const grammar = (lang: string) =>
  lang === 'lucy' ? Prism.languages.lucy : lang === 'ts' ? Prism.languages.typescript : Prism.languages.javascript;
const highlight = (code: string, lang: string) => Prism.highlight(code, grammar(lang), lang);

// "createTodoList" -> "todoList"; the default export is the file's own machine.
const machineName = (factory: string) =>
  factory === 'default' ? undefined : factory.replace(/^create/, '').replace(/^./, (c) => c.toLowerCase());

function factoriesOf(js: string): string[] {
  const names = [...js.matchAll(/^export function (create\w+)/gm)].map((match) => match[1]);
  return /^export default function/m.test(js) ? ['default', ...names] : names;
}

function parseData(text: string): unknown {
  if (!text.trim()) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

// The execution count, as a notebook keeps it: one more for every run on
// the page.
let runs = 0;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

class Cell extends HTMLElement {
  private source = '';
  private host = '';
  private js = '';
  private dts = '';
  private factory = '';
  private frame?: HTMLIFrameElement;
  private timer = 0;
  private started = false;

  private input!: HTMLTextAreaElement;
  private code!: HTMLElement;
  private count!: HTMLElement;
  private status!: HTMLElement;
  private out!: HTMLElement;
  private state!: HTMLOutputElement;
  private done!: HTMLElement;
  private picker!: HTMLSelectElement;
  private buttons!: HTMLElement;
  private data!: HTMLInputElement;
  private stage!: HTMLElement;
  private log!: HTMLOListElement;
  private problems!: HTMLOListElement;
  private compiled!: HTMLDetailsElement;

  connectedCallback() {
    if (this.input) return;
    const pre = this.querySelector('pre')!;
    this.source = (pre.textContent ?? '').replace(/\n$/, '') + '\n';
    this.host = this.dataset.host ?? '';
    this.count = this.querySelector('.cell__count')!;
    this.status = this.querySelector('.cell__status')!;
    this.build(pre);
    this.status.textContent = 'not run yet';

    // Run once the cell is near the screen; a page of cells doesn't start
    // them all at once.
    const seen = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        seen.disconnect();
        this.compile();
      }
    }, { rootMargin: '200px' });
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
    input.setAttribute('aria-label', 'Lucy source, editable');
    layers.append(input);
    code.append(layers);
    this.code = pre.querySelector('code') ?? pre;
    this.input = input;
    this.wireEditor();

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

    this.stage = el('div', 'cell__stage');
    this.stage.hidden = true;
    this.log = el('ol', 'cell__log');
    this.log.setAttribute('aria-label', 'What the machine did');

    this.compiled = el('details', 'cell__compiled');
    const summary = el('summary', 'cell__summary', 'compiled output');
    this.compiled.append(summary);
    this.compiled.addEventListener('toggle', () => this.showCompiled());

    out.append(head, send, this.stage, this.log, this.compiled);
    this.out = out;

    this.problems = el('ol', 'cell__problems');
    this.problems.hidden = true;
    this.append(this.problems, out);
  }

  private wireEditor() {
    const input = this.input;
    input.addEventListener('input', () => {
      this.source = input.value;
      this.paint();
      clearTimeout(this.timer);
      this.timer = window.setTimeout(() => this.compile(), 300);
    });
    input.addEventListener('focus', () => this.classList.add('cell--focused'));
    input.addEventListener('blur', () => this.classList.remove('cell--focused'));
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && event.shiftKey) {
        // Shift+Enter runs the cell, as in a notebook.
        event.preventDefault();
        this.runNow();
      } else if (event.key === 'Tab' && !event.shiftKey && !input.dataset.escaped) {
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
      input.dataset.escaped = event.key === 'Escape' ? 'yes' : '';
    });
  }

  private paint() {
    this.code.innerHTML = highlight(this.input.value, 'lucy') + '\n';
    // The textarea is sized by the code under it; keep it from scrolling
    // inside itself.
    this.input.scrollTop = 0;
    this.input.scrollLeft = 0;
  }

  // ----- Compiling ---------------------------------------------------------

  private async compile(force = false) {
    this.count.textContent = '[*]';
    this.status.textContent = this.started ? 'compiling' : 'loading the compiler';
    const { compile } = await loadCompiler();
    const started = performance.now();
    try {
      const { js, dts, warnings } = compile(this.source, 'machine.lucy', { print: false });
      const took = performance.now() - started;
      this.status.textContent = `compiled in ${took < 1 ? '<1' : took.toFixed(0)} ms`;
      this.classList.remove('cell--error');
      this.showProblems(warnings);
      this.dts = dts;
      if (js !== this.js || force || !this.started) {
        this.js = js;
        if (this.compiled.open) this.showCompiled();
        this.run();
      }
      this.count.textContent = `[${++runs}]`;
    } catch (error) {
      const diagnostics: Diagnostic[] = (error as { diagnostics?: Diagnostic[] }).diagnostics ?? [
        { severity: 'error', message: String((error as Error).message), line: 0, column: 0 },
      ];
      this.count.textContent = '[!]';
      this.status.textContent = 'didn’t compile';
      this.classList.add('cell--error');
      this.showProblems(diagnostics);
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
    const blocks = [
      ['JavaScript', this.js, 'js'],
      ['.d.ts', this.dts, 'ts'],
    ].map(([label, code, lang]) => {
      const pre = el('pre', `language-${lang === 'js' ? 'javascript' : 'typescript'} cell__output`);
      pre.dataset.label = label;
      const inner = el('code', `language-${lang === 'js' ? 'javascript' : 'typescript'}`);
      inner.innerHTML = highlight(code, lang);
      pre.append(inner);
      return pre;
    });
    const lines = this.js.split('\n').length;
    this.compiled.querySelector('summary')!.textContent = `compiled output · ${lines} lines of JavaScript`;
    this.compiled.replaceChildren(this.compiled.querySelector('summary')!, ...blocks);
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
    const frame = el('iframe', 'cell__frame');
    frame.title = 'The machine’s view';
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.srcdoc = this.stageDocument();
    this.stage.append(frame);
    this.frame = frame;
  }

  private stageDocument() {
    const base = document.baseURI;
    return `<!doctype html><html><head><meta charset="utf-8"><base href="${base}">
<link rel="stylesheet" href="styles/tokens.css"><link rel="stylesheet" href="styles/fonts.css">
<link rel="stylesheet" href="styles/base.css"><link rel="stylesheet" href="styles/stage.css"></head>
<body class="stage-page"><div class="stage"></div><script type="module">${runnerSource.replace(/<\/script/gi, '<\\/script')}</script></body></html>`;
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

  private show({ state, done }: { state: string; done: boolean }) {
    this.state.textContent = `'${state}'`;
    this.done.hidden = !done;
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
