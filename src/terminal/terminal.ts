// The terminal on the home page, in the browser: <lucy-terminal>, around
// the transcript src/pages/index.astro renders. It adds a prompt that runs
// commands: list and print the examples, compile them with the real
// compiler (WebAssembly, from @lucy/liblucy), run them (in a sandboxed
// iframe, src/workbench/runner.js) and send them events by typing their
// names, write a machine of your own in an inline editor, and open the
// man pages. History is on the arrow keys, completion on Tab, and the
// keys under the screen type the likely next commands, for phones.
import Prism from '../workbench/prism-browser.ts';
import runnerSource from '../workbench/runner.js?raw';
import { examples, exampleById } from '../workbench/examples.ts';
import { encodeSource } from '../workbench/codec.ts';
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

// The man pages `man` opens, by topic.
const manual: Record<string, { href: string; what: string }> = {
  overview: { href: 'language-overview/', what: 'the few concepts, on one page' },
  language: { href: 'docs/language/', what: 'the language guide, section by section' },
  views: { href: 'docs/views/', what: 'views, compiled to exact DOM changes' },
  install: { href: 'install/', what: 'lucyc, @lucy/liblucy, Vite and Astro' },
  contributing: { href: 'docs/contributing/', what: 'building and testing the compiler' },
  prism: { href: 'prism/', what: 'highlighting Lucy with Prism' },
  vscode: { href: 'vscode-extension/', what: 'the VS Code extension' },
  demos: { href: 'demos/', what: 'bigger machines, running' },
};

const commands: [string, string][] = [
  ['ls', 'list the example machines'],
  ['cat <name>', 'print an example’s source'],
  ['run <name>', 'compile it and run it; then type its events'],
  ['lucyc <name> [--ts|--dts]', 'print what it compiles to'],
  ['edit [name]', 'write a machine (or change an example) and run it'],
  ['open <name>', 'open it in the playground'],
  ['man [topic]', 'open a page of the manual'],
  ['install', 'how to install Lucy'],
  ['clear', 'clear the screen'],
];

const TEMPLATE = `initial state idle {
  go => busy
}

state busy {
  done => idle
}
`;

interface Running {
  name: string;
  events: string[];
  state: string;
  context: string;
  frame: HTMLIFrameElement;
  js: string;
  host: string;
  factory: string;
  view?: HTMLElement;
}

class Terminal extends HTMLElement {
  private screen!: HTMLElement;
  private form!: HTMLFormElement;
  private prompt!: HTMLElement;
  private input!: HTMLInputElement;
  private keys!: HTMLElement;
  private history: string[] = [];
  private back = 0;
  private running?: Running;
  private scratch = TEMPLATE;
  private busy = false;

  connectedCallback() {
    if (this.input) return;
    this.screen = this.querySelector('.term__screen')!;
    this.form = this.querySelector('.term__form')!;
    this.prompt = this.querySelector('.term__form .term__prompt')!;
    this.input = this.querySelector('.term__input')!;
    this.keys = this.querySelector('.term__keys')!;
    this.form.hidden = false;
    this.keys.hidden = false;

    this.form.addEventListener('submit', (event) => {
      event.preventDefault();
      const line = this.input.value;
      this.input.value = '';
      this.execute(line);
    });
    this.input.addEventListener('keydown', (event) => this.keydown(event));
    this.screen.addEventListener('click', (event) => {
      if (!getSelection()?.toString() && !(event.target as Element).closest('a, button, textarea, iframe')) {
        this.input.focus({ preventScroll: true });
      }
    });
    addEventListener('message', (event) => this.receive(event));
    this.suggest();
    // Warm the compiler up, so the first command doesn't wait for it.
    loadCompiler();
  }

  // ----- Input -------------------------------------------------------------

  private keydown(event: KeyboardEvent) {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      this.back = Math.max(0, Math.min(this.history.length, this.back + (event.key === 'ArrowUp' ? 1 : -1)));
      this.input.value = this.back === 0 ? '' : this.history[this.history.length - this.back];
    } else if (event.key === 'Tab') {
      event.preventDefault();
      this.complete();
    } else if (event.key === 'l' && event.ctrlKey) {
      event.preventDefault();
      this.clear();
    }
  }

  private complete() {
    const value = this.input.value;
    const words = value.split(/\s+/);
    const last = words.at(-1) ?? '';
    const pool = this.running
      ? [...this.running.events, 'state', 'context', 'exit']
      : words.length <= 1
        ? commands.map(([usage]) => usage.split(' ')[0])
        : words[0] === 'man'
          ? Object.keys(manual)
          : examples.map((example) => example.id);
    const matches = pool.filter((word) => word.startsWith(last));
    if (matches.length === 1) {
      words[words.length - 1] = matches[0];
      this.input.value = words.join(' ') + ' ';
    } else if (matches.length > 1) {
      this.echo(value);
      this.print(matches.join('  '), 'term__out term__out--dim');
    }
  }

  private suggest() {
    const keys = this.running
      ? [...this.running.events, 'state', 'context', 'exit']
      : ['help', 'ls', 'run toggle', 'run counter', 'cat todos', 'lucyc kettle', 'edit', 'man language'];
    this.keys.replaceChildren(
      ...keys.map((key) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'term__key';
        button.textContent = key;
        button.addEventListener('click', () => this.execute(key));
        return button;
      }),
    );
  }

  // ----- Output ------------------------------------------------------------

  private scrollDown() {
    this.screen.scrollTop = this.screen.scrollHeight;
  }

  private add(node: Node) {
    this.screen.insertBefore(node, this.form);
    this.scrollDown();
  }

  private print(text: string, className = 'term__out') {
    const line = document.createElement('p');
    line.className = className;
    line.textContent = text;
    this.add(line);
    return line;
  }

  private code(code: string, lang: 'lucy' | 'js' | 'ts') {
    const pre = document.createElement('pre');
    pre.className = `language-${lang === 'js' ? 'javascript' : lang === 'ts' ? 'typescript' : 'lucy'} term__code`;
    const inner = document.createElement('code');
    inner.innerHTML = highlight(code.replace(/\n$/, ''), lang);
    pre.append(inner);
    this.add(pre);
  }

  private echo(line: string) {
    const entry = document.createElement('p');
    entry.className = 'term__entry';
    const prompt = document.createElement('span');
    prompt.className = 'term__prompt';
    prompt.textContent = this.prompt.textContent;
    entry.append(prompt, ' ', line);
    this.add(entry);
  }

  private setPrompt() {
    this.prompt.textContent = this.running ? `${this.running.name}:${this.running.state}>` : 'lucy>';
  }

  private clear() {
    for (const node of [...this.screen.children]) if (node !== this.form) node.remove();
  }

  // ----- Commands ----------------------------------------------------------

  private async execute(line: string) {
    if (this.busy) return;
    const text = line.trim();
    this.echo(text);
    if (text) this.history.push(text);
    this.back = 0;
    if (!text) return;
    const [command, ...args] = text.split(/\s+/);
    this.busy = true;
    try {
      if (this.running) await this.machineCommand(command, args, text);
      else await this.shellCommand(command, args);
    } catch (error) {
      this.print(String((error as Error).message ?? error), 'term__out term__out--error');
    } finally {
      this.busy = false;
      this.setPrompt();
      this.suggest();
      this.scrollDown();
    }
  }

  private source(name: string | undefined): { name: string; lucy: string; host: string } | undefined {
    const id = (name ?? '').replace(/\.lucy$/, '');
    if (id === 'scratch') return { name: 'scratch', lucy: this.scratch, host: '' };
    const example = exampleById(id);
    if (!example) {
      this.print(name ? `lucy: ${name}: no such machine. Try ls.` : 'Which one? Try ls.', 'term__out term__out--error');
      return undefined;
    }
    return { name: example.id, lucy: example.lucy, host: example.host };
  }

  private async shellCommand(command: string, args: string[]) {
    switch (command) {
      case 'help':
      case '?':
        this.print('Commands:', 'term__out term__out--bright');
        for (const [usage, what] of commands) this.print(`  ${usage.padEnd(26)} ${what}`);
        this.print('Up and Down recall commands; Tab completes; Ctrl+L clears.', 'term__out term__out--dim');
        break;
      case 'ls':
        for (const example of examples) this.print(`${(example.id + '.lucy').padEnd(14)} ${example.hint}`);
        this.print(`${'scratch.lucy'.padEnd(14)} Yours: edit it with edit.`, 'term__out term__out--dim');
        break;
      case 'cat': {
        const file = this.source(args[0]);
        if (file) this.code(file.lucy, 'lucy');
        break;
      }
      case 'lucyc':
      case 'compile': {
        const flags = args.filter((arg) => arg.startsWith('-'));
        const file = this.source(args.find((arg) => !arg.startsWith('-')));
        if (!file) break;
        const result = await this.compile(file.lucy, flags.includes('--ts') ? 'ts' : 'js');
        if (!result) break;
        if (flags.includes('--dts')) this.code(result.dts, 'ts');
        else this.code(flags.includes('--ts') ? result.ts! : result.js, flags.includes('--ts') ? 'ts' : 'js');
        this.print(`${file.name}.lucy compiled in ${result.took} ms.`, 'term__out term__out--dim');
        break;
      }
      case 'run': {
        const file = this.source(args[0]);
        if (file) await this.start(file);
        break;
      }
      case 'edit':
        this.edit(args[0]);
        break;
      case 'open': {
        const file = this.source(args[0]);
        if (file) {
          this.print('Opening it in the playground…', 'term__out term__out--dim');
          location.href = new URL(`playground/#${encodeSource({ lucy: file.lucy, host: file.host })}`, document.baseURI).href;
        }
        break;
      }
      case 'man': {
        const topic = args[0];
        if (!topic) {
          this.print('Which page? The manual has:', 'term__out term__out--bright');
          for (const [name, page] of Object.entries(manual)) this.print(`  man ${name.padEnd(14)} ${page.what}`);
        } else if (manual[topic]) {
          this.print(`Opening lucy-${topic}…`, 'term__out term__out--dim');
          location.href = new URL(manual[topic].href, document.baseURI).href;
        } else {
          this.print(`No manual entry for ${topic}. Try man with no topic.`, 'term__out term__out--error');
        }
        break;
      }
      case 'install':
        this.print('# the native compiler, lucyc', 'term__out term__out--dim');
        this.print('curl -sSf https://lucy.spooky.click/install.sh | bash');
        this.print('# the same compiler as WebAssembly, for Node.js and the browser', 'term__out term__out--dim');
        this.print('npm install @lucy/liblucy');
        this.print('# compile .lucy imports in Vite, or use machines as Astro components', 'term__out term__out--dim');
        this.print('npm install @lucy/vite --save-dev');
        this.print('npm install @lucy/astro');
        this.print('More: man install', 'term__out term__out--dim');
        break;
      case 'clear':
        this.clear();
        break;
      case 'exit':
        this.print('There’s nothing to exit: no machine is running. (This is a web page; close the tab to leave.)', 'term__out term__out--dim');
        break;
      default:
        this.print(`lucy: command not found: ${command}. Try help.`, 'term__out term__out--error');
    }
  }

  private async compile(lucy: string, format: 'js' | 'ts' = 'js') {
    const { compile } = await loadCompiler();
    const started = performance.now();
    try {
      const { js, dts, warnings } = compile(lucy, 'machine.lucy', { print: false });
      const ts = format === 'ts' ? compile(lucy, 'machine.lucy', { print: false, format: 'ts' }).ts : undefined;
      this.problems(warnings);
      const took = performance.now() - started;
      return { js, dts, ts, took: took < 1 ? '<1' : took.toFixed(0) };
    } catch (error) {
      const diagnostics: Diagnostic[] = (error as { diagnostics?: Diagnostic[] }).diagnostics ?? [
        { severity: 'error', message: String((error as Error).message), line: 0, column: 0 },
      ];
      this.problems(diagnostics);
      return undefined;
    }
  }

  private problems(diagnostics: Diagnostic[]) {
    for (const diagnostic of diagnostics) {
      const where = diagnostic.line > 0 ? `machine.lucy:${diagnostic.line}:${diagnostic.column + 1}: ` : '';
      this.print(`${where}${diagnostic.severity}: ${diagnostic.message}`, `term__out term__out--${diagnostic.severity === 'error' ? 'error' : 'bright'}`);
    }
  }

  // ----- The inline editor -------------------------------------------------

  private edit(name?: string) {
    const file = name ? this.source(name) : { name: 'scratch', lucy: this.scratch, host: '' };
    if (!file) return;
    const box = document.createElement('div');
    box.className = 'term__editor';
    const label = document.createElement('p');
    label.className = 'term__out term__out--inverse';
    label.textContent = ` editing ${file.name === 'scratch' ? 'scratch' : file.name}.lucy  ·  Ctrl+Enter runs it  ·  Esc cancels `;
    const area = document.createElement('textarea');
    area.className = 'term__textarea';
    area.value = file.lucy;
    area.rows = Math.min(18, Math.max(6, file.lucy.split('\n').length + 1));
    area.spellcheck = false;
    area.setAttribute('autocapitalize', 'off');
    area.setAttribute('aria-label', 'Lucy source');
    const actions = document.createElement('p');
    actions.className = 'term__out';
    const run = document.createElement('button');
    run.type = 'button';
    run.className = 'term__key';
    run.textContent = 'run it';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'term__key';
    cancel.textContent = 'cancel';
    actions.append(run, ' ', cancel);
    box.append(label, area, actions);
    this.add(box);
    this.form.hidden = true;
    area.focus();

    const finish = async (go: boolean) => {
      this.form.hidden = false;
      box.remove();
      if (go) {
        this.scratch = area.value;
        this.echo(`run scratch   # ${area.value.split('\n').length} lines, from the editor`);
        this.code(area.value, 'lucy');
        this.busy = true;
        try {
          await this.start({ name: 'scratch', lucy: area.value, host: file.host });
        } finally {
          this.busy = false;
          this.setPrompt();
          this.suggest();
        }
      }
      this.input.focus();
    };
    area.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        finish(true);
      } else if (event.key === 'Escape') {
        finish(false);
      } else if (event.key === 'Tab' && !event.shiftKey) {
        event.preventDefault();
        area.setRangeText('  ', area.selectionStart, area.selectionEnd, 'end');
      }
    });
    run.addEventListener('click', () => finish(true));
    cancel.addEventListener('click', () => finish(false));
  }

  // ----- Running a machine -------------------------------------------------

  private async start(file: { name: string; lucy: string; host: string }) {
    const result = await this.compile(file.lucy);
    if (!result) {
      this.print('It didn’t compile, so it isn’t running. edit it, or try another.', 'term__out term__out--dim');
      return;
    }
    const factories = factoriesOf(result.js);
    const factory = factories.at(-1);
    if (!factory) {
      this.print('It compiled, but it has no machine to run.', 'term__out term__out--dim');
      return;
    }
    const name = machineName(factory) ?? file.name;
    const frame = document.createElement('iframe');
    frame.className = 'term__frame';
    frame.title = `${name}’s view`;
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.srcdoc = this.stageDocument();
    const view = document.createElement('div');
    view.className = 'term__view';
    view.hidden = true;
    view.append(frame);
    this.add(view);
    this.running = {
      name,
      events: machineEvents(file.lucy, machineName(factory)),
      state: '…',
      context: '{}',
      frame,
      js: result.js,
      host: file.host,
      factory,
      view,
    };
  }

  private stageDocument() {
    const base = document.baseURI;
    return `<!doctype html><html><head><meta charset="utf-8"><base href="${base}">
<link rel="stylesheet" href="styles/tokens.css"><link rel="stylesheet" href="styles/fonts.css">
<link rel="stylesheet" href="styles/base.css"><link rel="stylesheet" href="styles/stage.css"></head>
<body class="stage-page"><div class="stage"></div><script type="module">${runnerSource.replace(/<\/script/gi, '<\\/script')}</script></body></html>`;
  }

  private async machineCommand(command: string, args: string[], text: string) {
    const running = this.running!;
    switch (command) {
      case 'exit':
      case 'stop':
      case 'q':
        running.frame.remove();
        running.view?.remove();
        this.print(`${running.name} stopped.`, 'term__out term__out--dim');
        this.running = undefined;
        return;
      case 'state':
        this.print(`'${running.state}'`, 'term__out term__out--bright');
        return;
      case 'context':
        this.print(running.context);
        return;
      case 'events':
        this.print(running.events.join('  ') || 'It takes no events.');
        return;
      case 'help':
        this.print(`${running.name} is running. Type an event to send it, with data after it if you like (text or JSON).`);
        this.print(`  events: ${running.events.join('  ') || 'none'}`);
        this.print('  state, context, events, exit', 'term__out term__out--dim');
        return;
    }
    const data = parseData(text.slice(command.length));
    running.frame.contentWindow?.postMessage({ type: 'send', event: data === undefined ? { type: command } : { type: command, data } }, '*');
    // Let the machine answer before the prompt comes back.
    await new Promise((resolve) => setTimeout(resolve, 60));
    void args;
  }

  private receive(event: MessageEvent) {
    const running = this.running;
    if (!running || event.source !== running.frame.contentWindow || !event.data?.lucyRunner) return;
    const message = event.data;
    switch (message.type) {
      case 'ready':
        running.frame.contentWindow!.postMessage({ type: 'run', js: running.js, host: running.host, factory: running.factory }, '*');
        break;
      case 'started':
        this.track(message);
        if (message.hasView && running.view) {
          running.view.hidden = false;
          // Keep the view after the prompt's output, where it was started.
        }
        this.print(
          `${running.name} started in '${message.state}'.` +
            (running.events.length ? ` Its events: ${running.events.join(', ')}. Type one to send it; exit to stop.` : ' It takes no events; exit to stop.') +
            (message.hasView ? ' Its view is above.' : ''),
          'term__out term__out--bright',
        );
        break;
      case 'event': {
        const what = !message.handled
          ? `${message.event} isn’t handled in '${message.state}'.`
          : message.changed
            ? `→ '${message.state}'${message.done ? ' (final)' : ''}`
            : `${message.event} changed nothing (a guard said no?).`;
        this.print(what, message.handled ? 'term__out term__out--bright' : 'term__out term__out--dim');
        this.track(message);
        break;
      }
      case 'update':
        this.print(`on its own → '${message.state}'`, 'term__out term__out--bright');
        this.track(message);
        break;
      case 'log':
        this.print(`[${message.kind}] ${message.text}`, message.kind === 'error' ? 'term__out term__out--error' : 'term__out term__out--dim');
        break;
      case 'error':
        this.print(`error: ${message.message}`, 'term__out term__out--error');
        break;
      case 'height':
        running.frame.style.height = `${Math.min(message.height, 320)}px`;
        break;
    }
  }

  private track({ state, context }: { state: string; context: string }) {
    if (!this.running) return;
    this.running.state = state;
    this.running.context = context;
    this.setPrompt();
  }
}

export function defineTerminal() {
  if (!customElements.get('lucy-terminal')) customElements.define('lucy-terminal', Terminal);
}
