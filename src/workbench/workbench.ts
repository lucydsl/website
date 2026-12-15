// The workbench in the browser: <lucy-workbench>, around the markup that
// src/components/Workbench.astro renders. It loads the compiler (the same
// one lucyc is, built to WebAssembly in @lucy/liblucy), compiles what's in
// the editor as you type, shows the output and the problems, and runs the
// machine in a sandboxed iframe (runner.js), where its view is shown.
import Prism from './prism-browser.ts';
import runnerSource from './runner.js?raw';
import { examples, exampleById, type Example } from './examples.ts';
import { decodeHash, encodeSource, type Source } from './codec.ts';
import { machineEvents } from './events.ts';
import { Diagram, type Graph } from '../notebook/graph.ts';

type Liblucy = typeof import('@lucy/liblucy');
interface Diagnostic {
  severity: 'error' | 'warning';
  message: string;
  line: number;
  column: number;
}

// The compiler is loaded once, for every workbench on the page.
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

// Text or JSON, as typed in the run pane's data field.
function parseData(text: string): unknown {
  if (!text.trim()) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

class Workbench extends HTMLElement {
  private source: Source = { lucy: '', host: '' };
  private js = '';
  private factory = '';
  private factories: string[] = [];
  private timer = 0;
  private frame?: HTMLIFrameElement;
  private diagram?: Diagram;
  private options = { target: 'dom', hydrate: false };

  private $<T extends Element = HTMLElement>(selector: string): T {
    return this.querySelector(selector) as T;
  }

  private get full() {
    return this.hasAttribute('data-full');
  }

  connectedCallback() {
    // The pieces only JavaScript makes work.
    for (const hidden of this.querySelectorAll<HTMLElement>('[data-tab="run"], [data-action="share"], .workbench__options')) {
      hidden.hidden = false;
    }
    const select = this.$<HTMLSelectElement>('.workbench__bar .workbench__select');
    select.disabled = false;
    select.addEventListener('change', () => {
      this.load(exampleById(select.value)!);
      if (this.full) history.replaceState(null, '', location.pathname + `#example=${select.value}`);
    });

    for (const tab of this.querySelectorAll<HTMLButtonElement>('.workbench__tab')) {
      tab.addEventListener('click', () => this.showTab(tab));
    }
    for (const input of this.querySelectorAll<HTMLTextAreaElement>('.editor__input')) {
      this.wireEditor(input);
    }
    for (const option of this.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-option]')) {
      option.addEventListener('change', () => {
        this.options = {
          target: this.$<HTMLSelectElement>('[data-option="target"]').value,
          hydrate: this.$<HTMLInputElement>('[data-option="hydrate"]').checked,
        };
        this.compile();
      });
    }
    this.$('[data-action="share"]').addEventListener('click', () => this.share());
    this.$('[data-action="restart"]').addEventListener('click', () => this.run());
    this.$<HTMLSelectElement>('[data-run="factory"]').addEventListener('change', (event) => {
      this.factory = (event.target as HTMLSelectElement).value;
      this.run();
    });
    this.$<HTMLInputElement>('.run__input').addEventListener('keydown', (event) => {
      if (event.key === 'Enter') this.$<HTMLButtonElement>('.run__event')?.click();
    });

    addEventListener('message', (event) => this.receive(event));
    addEventListener('hashchange', () => {
      if (this.loadFromHash()) this.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    if (!this.loadFromHash()) this.load(exampleById(this.dataset.example!) ?? examples[0]);
    this.showTab(this.$<HTMLButtonElement>('[data-tab="run"]'));
  }

  // ----- Loading -------------------------------------------------------

  private loadFromHash(): boolean {
    const wanted = decodeHash(location.hash);
    if (!wanted) return false;
    if ('example' in wanted) {
      const example = exampleById(wanted.example);
      if (!example) return false;
      this.load(example);
    } else {
      this.load({ ...wanted, id: '', title: 'Your machine', hint: 'From a link. Edit it as you like.' });
    }
    return true;
  }

  private load(example: Example) {
    const select = this.$<HTMLSelectElement>('.workbench__bar .workbench__select');
    if (example.id) {
      select.value = example.id;
    } else {
      if (!select.querySelector('[value=""]')) select.prepend(new Option('Your machine', ''));
      select.value = '';
    }
    this.$('.workbench__hint').textContent = example.hint;
    this.setFile('lucy', example.lucy);
    this.setFile('host', example.host);
    this.factory = '';
    this.compile();
  }

  private setFile(file: 'lucy' | 'host', code: string) {
    const input = this.$<HTMLTextAreaElement>(`.editor__input[data-file="${file}"]`);
    input.value = code;
    this.source[file] = code;
    this.paint(input);
  }

  // ----- The editor ------------------------------------------------------

  private wireEditor(input: HTMLTextAreaElement) {
    const editor = input.closest('.editor')!;
    const layers = editor.querySelector<HTMLElement>('.editor__highlight')!;
    const marks = editor.querySelector<HTMLElement>('.editor__marks')!;
    const gutter = editor.querySelector<HTMLElement>('.editor__gutter')!;
    input.addEventListener('input', () => {
      this.source[input.dataset.file as 'lucy' | 'host'] = input.value;
      this.paint(input);
      clearTimeout(this.timer);
      this.timer = window.setTimeout(() => this.compile(), 250);
    });
    input.addEventListener('scroll', () => {
      const shift = `translate(${-input.scrollLeft}px, ${-input.scrollTop}px)`;
      layers.style.transform = shift;
      marks.style.transform = `translateY(${-input.scrollTop}px)`;
      gutter.style.transform = `translateY(${-input.scrollTop}px)`;
    });
    input.addEventListener('keydown', (event) => {
      // Tab indents (two spaces); Escape then Tab leaves, as in most editors.
      if (event.key === 'Tab' && !event.shiftKey && !input.dataset.escaped) {
        event.preventDefault();
        input.setRangeText('  ', input.selectionStart, input.selectionEnd, 'end');
        input.dispatchEvent(new Event('input'));
      } else if (event.key === 'Enter') {
        // Keep the indentation of the line above.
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

  private paint(input: HTMLTextAreaElement) {
    const editor = input.closest('.editor')!;
    editor.querySelector('.editor__highlight code')!.innerHTML = highlight(input.value, input.dataset.lang!) + '\n';
    const lines = input.value.split('\n').length;
    editor.querySelector('.editor__gutter')!.textContent = Array.from({ length: lines }, (_, i) => i + 1).join('\n');
  }

  private mark(diagnostics: Diagnostic[]) {
    const marks = this.$('.editor[data-panel="lucy"] .editor__marks');
    marks.replaceChildren(
      ...diagnostics
        .filter((diagnostic) => diagnostic.line > 0)
        .map((diagnostic) => {
          const band = document.createElement('span');
          band.className = `editor__mark editor__mark--${diagnostic.severity}`;
          band.style.setProperty('--editor-line', String(diagnostic.line - 1));
          return band;
        }),
    );
  }

  private goTo(line: number, column: number) {
    this.showTab(this.$<HTMLButtonElement>('[data-tab="lucy"]'));
    const input = this.$<HTMLTextAreaElement>('.editor__input[data-file="lucy"]');
    const lines = input.value.split('\n');
    const offset = lines.slice(0, line - 1).reduce((sum, text) => sum + text.length + 1, 0) + column;
    input.focus();
    input.setSelectionRange(offset, offset);
  }

  // ----- Tabs ------------------------------------------------------------

  private showTab(tab: HTMLButtonElement) {
    const list = tab.closest('[role="tablist"]')!;
    const pane = list.parentElement!;
    for (const other of list.querySelectorAll<HTMLButtonElement>('[role="tab"]')) {
      const selected = other === tab;
      other.setAttribute('aria-selected', String(selected));
      other.classList.toggle('workbench__tab--active', selected);
      const panel = pane.querySelector<HTMLElement>(`[data-panel="${other.dataset.tab}"]`);
      if (panel) panel.hidden = !selected;
    }
  }

  // ----- Compiling -------------------------------------------------------

  private async compile() {
    const status = this.$('.workbench__status');
    const { compile } = await loadCompiler();
    const { lucy, host } = this.source;
    const options = { print: false, target: this.options.target as 'dom' | 'ssr', hydrate: this.options.hydrate };
    const started = performance.now();
    try {
      const { js, dts, warnings } = compile(lucy, 'machine.lucy', options);
      const { ts } = compile(lucy, 'machine.lucy', { ...options, format: 'ts' });
      const took = performance.now() - started;
      status.textContent = `compiled in ${took < 1 ? '<1' : took.toFixed(0)} ms`;
      this.problems(warnings);
      this.output('js', js, 'js');
      this.output('dts', dts, 'ts');
      this.output('ts', ts, 'ts');
      this.$('.workbench__output').classList.remove('workbench__output--stale');

      // The run pane always runs the browser's build.
      const dom = this.options.target === 'dom' && !this.options.hydrate
        ? js
        : compile(lucy, 'machine.lucy', { print: false }).js;
      if (dom !== this.js || host !== this.ranHost) {
        this.js = dom;
        this.run();
      }
    } catch (error) {
      const diagnostics: Diagnostic[] = (error as { diagnostics?: Diagnostic[] }).diagnostics ?? [
        { severity: 'error', message: String((error as Error).message), line: 0, column: 0 },
      ];
      status.textContent = 'didn’t compile';
      this.$('.workbench__output').classList.add('workbench__output--stale');
      this.problems(diagnostics);
    }
    if (this.full) history.replaceState(null, '', location.pathname + '#' + encodeSource(this.source));
  }

  private output(id: string, code: string, lang: string) {
    this.$(`[data-panel="${id}"] code`).innerHTML = highlight(code, lang);
  }

  private problems(diagnostics: Diagnostic[]) {
    const list = this.$('.workbench__problems');
    this.mark(diagnostics);
    if (diagnostics.length === 0) {
      const ok = document.createElement('li');
      ok.className = 'problem problem--ok';
      ok.textContent = 'No errors or warnings.';
      list.replaceChildren(ok);
      return;
    }
    list.replaceChildren(
      ...diagnostics.map((diagnostic) => {
        const item = document.createElement('li');
        item.className = `problem problem--${diagnostic.severity}`;
        const where = document.createElement(diagnostic.line > 0 ? 'button' : 'span');
        where.className = 'problem__where';
        where.textContent = diagnostic.line > 0 ? `${diagnostic.line}:${diagnostic.column + 1}` : 'file';
        if (diagnostic.line > 0) where.addEventListener('click', () => this.goTo(diagnostic.line, diagnostic.column));
        const severity = document.createElement('span');
        severity.className = `problem__severity problem__severity--${diagnostic.severity}`;
        severity.textContent = diagnostic.severity;
        item.append(where, severity, ' ' + diagnostic.message);
        return item;
      }),
    );
  }

  // ----- Running ---------------------------------------------------------

  private ranHost = '';

  private run() {
    this.ranHost = this.source.host;
    this.factories = factoriesOf(this.js);
    if (!this.factories.includes(this.factory)) this.factory = this.factories.at(-1) ?? '';

    const picker = this.$<HTMLSelectElement>('[data-run="factory"]');
    picker.replaceChildren(
      ...this.factories.map((factory) => new Option(machineName(factory) ?? 'the file’s machine', factory, false, factory === this.factory)),
    );
    picker.closest<HTMLElement>('.run__machine')!.hidden = this.factories.length < 2;

    this.$('.run__log').replaceChildren();
    this.$('.run__context').textContent = '{}';
    this.$('.run__value').textContent = '–';
    this.$('.run__stage').hidden = true;
    this.$('.run__graph').hidden = true;
    this.diagram = undefined;
    this.buttons(machineEvents(this.source.lucy, machineName(this.factory)));
    if (!this.factory) return;

    // A fresh iframe each run, so nothing of the last machine is left.
    const stage = this.$('.run__stage');
    this.frame?.remove();
    const frame = document.createElement('iframe');
    frame.className = 'run__frame';
    frame.title = 'The machine’s view';
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.srcdoc = this.stageDocument();
    stage.append(frame);
    this.frame = frame;
  }

  // The iframe's page: the site's tokens and fonts, so a view looks at home,
  // and the runner.
  private stageDocument() {
    const base = document.baseURI;
    return `<!doctype html><html><head><meta charset="utf-8"><base href="${base}">
<link rel="stylesheet" href="styles/tokens.css"><link rel="stylesheet" href="styles/fonts.css">
<link rel="stylesheet" href="styles/base.css"><link rel="stylesheet" href="styles/stage.css"></head>
<body class="stage-page"><div class="stage"></div><script type="module">${runnerSource.replace(/<\/script/gi, '<\\/script')}</script></body></html>`;
  }

  private buttons(events: string[]) {
    const holder = this.$('.run__buttons');
    holder.replaceChildren(
      ...events.map((name) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'run__event';
        button.textContent = name;
        button.addEventListener('click', () => {
          const data = parseData(this.$<HTMLInputElement>('.run__input').value);
          this.frame?.contentWindow?.postMessage({ type: 'send', event: data === undefined ? { type: name } : { type: name, data } }, '*');
        });
        return button;
      }),
    );
    if (events.length === 0) holder.textContent = 'no events';
  }

  private receive(event: MessageEvent) {
    if (!this.frame || event.source !== this.frame.contentWindow || !event.data?.lucyRunner) return;
    const message = event.data;
    switch (message.type) {
      case 'ready':
        this.frame.contentWindow!.postMessage({ type: 'run', js: this.js, host: this.source.host, factory: this.factory }, '*');
        break;
      case 'graph':
        this.drawGraph(message.graph);
        break;
      case 'started':
        this.$('.run__stage').hidden = !message.hasView;
        this.show(message);
        this.entry('start', `starts in '${message.state}'`);
        break;
      case 'event': {
        const what = !message.handled
          ? `isn’t handled in this state`
          : message.changed
            ? `→ '${message.state}'`
            : 'changed nothing (a guard?)';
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
        this.frame.style.height = `${Math.min(message.height, 480)}px`;
        break;
    }
  }

  // The machine's state diagram, lit at its state (src/notebook/graph.ts).
  private drawGraph(graph: Graph) {
    const holder = this.$('.run__graph');
    holder.hidden = graph.states.length < 2 || !graph.edges.some((edge) => edge.from !== edge.to);
    if (holder.hidden) return;
    this.diagram = new Diagram(graph);
    this.diagram.current(this.$('.run__value').textContent?.replace(/^'|'$/g, ''));
    this.$('.run__diagram').replaceChildren(this.diagram.element);
  }

  private show({ state, done, context }: { state: string; done: boolean; context: string }) {
    this.diagram?.current(state);
    this.$('.run__value').textContent = `'${state}'`;
    this.$('.run__done').hidden = !done;
    this.$('.run__context').textContent = context;
  }

  private entry(kind: string, text: string) {
    const log = this.$('.run__log');
    const item = document.createElement('li');
    item.className = `run__entry run__entry--${kind}`;
    item.textContent = text;
    log.append(item);
    while (log.children.length > 200) log.firstElementChild!.remove();
    log.scrollTop = log.scrollHeight;
  }

  // ----- Sharing ---------------------------------------------------------

  private async share() {
    const button = this.$<HTMLButtonElement>('[data-action="share"]');
    const url = new URL('playground/#' + encodeSource(this.source), document.baseURI).href;
    try {
      await navigator.clipboard.writeText(url);
      button.textContent = 'link copied';
    } catch {
      location.href = url;
    }
    setTimeout(() => (button.textContent = 'copy link'), 2000);
  }
}

export function defineWorkbench() {
  if (!customElements.get('lucy-workbench')) customElements.define('lucy-workbench', Workbench);
}
