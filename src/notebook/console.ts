// The console on the home page, in the browser: <lucy-console>, around the
// session src/components/Console.astro renders. It's attached to the same
// kernel as the page's cells (src/notebook/kernel.ts): the same compiler,
// and the same execution count, so [n] goes on from one to the other.
//
// Commands list and print the examples, compile them, run them (in a
// sandboxed iframe, src/workbench/runner.js) and edit a machine of your
// own. While a machine runs, it sits above the prompt (its state diagram,
// lit at its state, and its view), and you send it events by typing their
// names, or tapping them: the keys under the prompt are the likely next
// commands, for phones. History is on the arrow keys, completion on Tab.
import { encodeSource } from '../workbench/codec.ts';
import { examples, exampleById } from '../workbench/examples.ts';
import { machineEvents } from '../workbench/events.ts';
import { Diagram, type Graph } from './graph.ts';
import {
  advanceCount,
  compileLucy,
  el,
  factoriesOf,
  highlight,
  loadCompiler,
  machineName,
  nextCount,
  parseData,
  runnerFrame,
  type Diagnostic,
} from './kernel.ts';

// The pages `docs` opens, by topic.
const manual: Record<string, { href: string; what: string }> = {
  overview: { href: 'language-overview/', what: 'the few ideas, on one page' },
  language: { href: 'docs/language/', what: 'the language guide' },
  views: { href: 'docs/views/', what: 'views, compiled to exact DOM changes' },
  install: { href: 'install/', what: 'lucyc, @lucy/liblucy, Vite and Astro' },
  contributing: { href: 'docs/contributing/', what: 'building and testing the compiler' },
  prism: { href: 'prism/', what: 'highlighting Lucy with Prism' },
  vscode: { href: 'vscode-extension/', what: 'the VS Code extension' },
  demos: { href: 'demos/', what: 'bigger machines, running' },
};

const commands: [string, string][] = [
  ['ls', 'list the example machines'],
  ['cat <name>', 'print one'],
  ['run <name>', 'run it; then send it events'],
  ['lucyc <name> [--ts|--dts]', 'print what it compiles to'],
  ['edit [name]', 'write a machine (or change one) and run it'],
  ['open <name>', 'open it in the playground'],
  ['docs [topic]', 'open a page of the docs'],
  ['install', 'how to install Lucy'],
  ['clear', 'clear the console'],
];

// What still works as a command while a machine is running.
const shellCommands = new Set(['ls', 'cat', 'lucyc', 'compile', 'run', 'edit', 'open', 'docs', 'man', 'install', 'clear']);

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
  done: boolean;
  frame: HTMLIFrameElement;
  js: string;
  host: string;
  factory: string;
  diagram?: Diagram;
}

type Tone = 'plain' | 'muted' | 'live' | 'error' | 'warning';

class Console extends HTMLElement {
  private screen!: HTMLElement;
  private form!: HTMLFormElement;
  private count!: HTMLElement;
  private prompt!: HTMLElement;
  private input!: HTMLInputElement;
  private keys!: HTMLElement;
  private status!: HTMLElement;
  private machine!: HTMLElement;
  private graph!: HTMLElement;
  private view!: HTMLElement;
  private history: string[] = [];
  private back = 0;
  private running?: Running;
  private scratch = TEMPLATE;
  private busy = false;

  connectedCallback() {
    if (this.input) return;
    this.screen = this.querySelector('.console__screen')!;
    this.form = this.querySelector('.console__form')!;
    this.count = this.form.querySelector('.console__count')!;
    this.prompt = this.form.querySelector('.console__prompt')!;
    this.input = this.querySelector('.console__input')!;
    this.keys = this.querySelector('.console__keys')!;
    this.status = this.querySelector('.console__status')!;
    this.machine = this.querySelector('.console__machine')!;
    this.graph = this.querySelector('.console__graph')!;
    this.view = this.querySelector('.console__view')!;

    // The session so far, as rendered, counts.
    advanceCount(this.querySelectorAll('.console__entry').length);

    this.input.disabled = false;
    this.input.placeholder = 'type a command, or tap one below';
    this.form.addEventListener('submit', (event) => {
      event.preventDefault();
      const line = this.input.value;
      this.input.value = '';
      this.execute(line);
    });
    this.input.addEventListener('keydown', (event) => this.keydown(event));
    for (const tool of this.querySelectorAll<HTMLButtonElement>('.console__tool')) tool.disabled = false;
    this.querySelector('[data-console="clear"]')?.addEventListener('click', () => this.clear());
    this.querySelector('[data-console="help"]')?.addEventListener('click', () => this.execute('help'));
    addEventListener('message', (event) => this.receive(event));

    // Show the end of the session: where it's got to.
    this.toEnd();

    // The session ends with `run toggle`: carry it on, live, so the
    // toggle is there to press.
    this.setStatus('loading the compiler');
    loadCompiler().then(() => this.setStatus('ready'));
    const toggle = exampleById('toggle')!;
    this.start({ name: 'toggle', lucy: toggle.lucy, host: toggle.host }, true).then(() => this.suggest());
  }

  // ----- Input -------------------------------------------------------------

  private keydown(event: KeyboardEvent) {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      if (!this.history.length) return;
      event.preventDefault();
      this.back = Math.max(0, Math.min(this.history.length, this.back + (event.key === 'ArrowUp' ? 1 : -1)));
      this.input.value = this.back === 0 ? '' : this.history[this.history.length - this.back];
    } else if (event.key === 'Tab' && this.input.value.trim()) {
      // Tab completes; on an empty line it moves on, as Tab should.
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
    const pool = this.running && words.length <= 1
      ? [...this.running.events, 'state', 'context', 'exit', ...shellCommands]
      : words.length <= 1
        ? [...commands.map(([usage]) => usage.split(' ')[0]), 'help']
        : words[0] === 'docs' || words[0] === 'man'
          ? Object.keys(manual)
          : [...examples.map((example) => example.id), 'scratch'];
    const matches = [...new Set(pool.filter((word) => word.startsWith(last)))];
    if (matches.length === 1) {
      words[words.length - 1] = matches[0];
      this.input.value = words.join(' ') + ' ';
    } else if (matches.length > 1) {
      this.print(matches.join('  '), 'muted');
    }
  }

  // The keys under the prompt: what you'd likely type next.
  private suggest() {
    const running = this.running;
    const keys: [string, string][] = running
      ? [
          ...running.events.map((name): [string, string] => [name, 'console__key console__key--event']),
          ['state', 'console__key'],
          ['context', 'console__key'],
          ['exit', 'console__key'],
        ]
      : ['help', 'ls', 'run counter', 'run light', 'run kettle', 'cat todos', 'lucyc toggle', 'edit'].map((key) => [key, 'console__key']);
    this.keys.replaceChildren(
      ...keys.map(([key, className]) => {
        const button = el('button', className, key);
        button.type = 'button';
        button.addEventListener('click', () => this.execute(key));
        return button;
      }),
    );
  }

  private setStatus(text: string) {
    this.status.textContent = text;
  }

  // ----- Output ------------------------------------------------------------

  private add(node: Node) {
    this.screen.append(node);
    this.toEnd();
  }

  private toEnd() {
    this.screen.scrollTop = this.screen.scrollHeight;
  }

  private print(text: string, tone: Tone = 'plain') {
    const line = el('p', tone === 'plain' ? 'console__out' : `console__out console__out--${tone}`, text);
    this.add(line);
    return line;
  }

  private code(code: string, lang: 'lucy' | 'js' | 'ts') {
    const name = lang === 'js' ? 'javascript' : lang === 'ts' ? 'typescript' : 'lucy';
    const pre = el('pre', `language-${name} console__code`);
    const inner = el('code', `language-${name}`);
    inner.innerHTML = highlight(code.replace(/\n$/, ''), lang);
    pre.append(inner);
    this.add(pre);
  }

  private echo(line: string) {
    const entry = el('p', 'console__entry');
    entry.append(el('span', 'console__count', `[${nextCount()}]`), this.promptNode(), el('span', 'console__command', line));
    this.add(entry);
  }

  private promptNode() {
    const prompt = el('span', 'console__prompt');
    if (this.running) prompt.append(el('span', 'console__machine-name', this.running.name), el('span', 'console__state', `'${this.running.state}'`));
    prompt.append('›');
    return prompt;
  }

  private setPrompt() {
    this.prompt.replaceWith(this.promptNode());
    this.prompt = this.form.querySelector('.console__prompt')!;
  }

  private clear() {
    this.screen.replaceChildren();
    this.input.focus();
  }

  // ----- Commands ----------------------------------------------------------

  private async execute(line: string) {
    if (this.busy) return;
    const text = line.trim();
    if (!text) return;
    this.echo(text);
    this.history.push(text);
    this.back = 0;
    const [command, ...args] = text.split(/\s+/);
    this.busy = true;
    try {
      // While a machine runs, what you type is sent to it, unless it's a
      // command (and not one of its events): `run counter` runs the counter.
      const shell = this.running && shellCommands.has(command) && !this.running.events.includes(command);
      if (this.running && !shell) await this.machineCommand(command, text);
      else await this.shellCommand(command, args);
    } catch (error) {
      this.print(String((error as Error).message ?? error), 'error');
    } finally {
      this.busy = false;
      this.setPrompt();
      this.suggest();
    }
  }

  private source(name: string | undefined): { name: string; lucy: string; host: string } | undefined {
    const id = (name ?? '').replace(/\.lucy$/, '');
    if (id === 'scratch') return { name: 'scratch', lucy: this.scratch, host: '' };
    const example = exampleById(id);
    if (!example) {
      this.print(name ? `There’s no machine called ${name}. ls lists them.` : 'Which one? ls lists them.', 'error');
      return undefined;
    }
    return { name: example.id, lucy: example.lucy, host: example.host };
  }

  private async shellCommand(command: string, args: string[]) {
    switch (command) {
      case 'help':
      case '?':
        for (const [usage, what] of commands) this.print(`${usage.padEnd(26)} ${what}`);
        this.print('Up and Down recall commands; Tab completes.', 'muted');
        break;
      case 'ls':
        for (const example of examples) this.print(`${example.id.padEnd(10)} ${example.hint}`);
        this.print(`${'scratch'.padEnd(10)} Yours: write it with edit.`, 'muted');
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
        const ts = flags.includes('--ts');
        const result = await this.compile(file.lucy, ts ? 'ts' : 'js');
        if (!result) break;
        if (flags.includes('--dts')) this.code(result.dts, 'ts');
        else this.code(ts ? result.ts! : result.js, ts ? 'ts' : 'js');
        this.print(`${file.name}.lucy compiled in ${result.took} ms.`, 'muted');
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
          this.print('Opening it in the playground…', 'muted');
          location.href = new URL(`playground/#${encodeSource({ lucy: file.lucy, host: file.host })}`, document.baseURI).href;
        }
        break;
      }
      case 'docs':
      case 'man': {
        const topic = args[0];
        if (!topic) {
          for (const [name, page] of Object.entries(manual)) this.print(`docs ${name.padEnd(13)} ${page.what}`);
        } else if (manual[topic]) {
          this.print('Opening it…', 'muted');
          location.href = new URL(manual[topic].href, document.baseURI).href;
        } else {
          this.print(`There’s no page about ${topic}. docs lists them.`, 'error');
        }
        break;
      }
      case 'install':
        this.print('# the compiler, lucyc', 'muted');
        this.print('curl -sSf https://lucy.spooky.click/install.sh | bash');
        this.print('# the same compiler as WebAssembly, for Node.js and the browser', 'muted');
        this.print('npm install @lucy/liblucy');
        this.print('# .lucy imports in Vite; machines as Astro components', 'muted');
        this.print('npm install @lucy/vite --save-dev');
        this.print('npm install @lucy/astro');
        break;
      case 'clear':
        this.clear();
        break;
      case 'exit':
        this.print('No machine is running.', 'muted');
        break;
      default:
        this.print(`There’s no command ${command}. help lists them.`, 'error');
    }
  }

  private async compile(lucy: string, format: 'js' | 'ts' = 'js') {
    try {
      const result = await compileLucy(lucy, format);
      this.problems(result.warnings);
      return result;
    } catch (diagnostics) {
      this.problems(diagnostics as Diagnostic[]);
      return undefined;
    }
  }

  private problems(diagnostics: Diagnostic[]) {
    for (const diagnostic of diagnostics) {
      const where = diagnostic.line > 0 ? `${diagnostic.line}:${diagnostic.column + 1} ` : '';
      this.print(`${where}${diagnostic.severity}: ${diagnostic.message}`, diagnostic.severity === 'error' ? 'error' : 'warning');
    }
  }

  // ----- The editor --------------------------------------------------------

  private edit(name?: string) {
    const file = name ? this.source(name) : { name: 'scratch', lucy: this.scratch, host: '' };
    if (!file) return;
    const box = el('div', 'console__editor');
    const area = el('textarea', 'console__textarea');
    area.value = file.lucy;
    area.rows = Math.min(14, Math.max(6, file.lucy.split('\n').length + 1));
    area.spellcheck = false;
    area.setAttribute('autocapitalize', 'off');
    area.setAttribute('aria-label', `Lucy source of ${file.name}. Ctrl+Enter runs it; Escape cancels.`);
    const actions = el('p', 'console__actions');
    const run = el('button', 'console__key console__key--event', 'run it');
    run.type = 'button';
    const cancel = el('button', 'console__key', 'cancel');
    cancel.type = 'button';
    actions.append(run, cancel, el('span', 'console__hint', 'Ctrl+Enter runs it · Esc cancels'));
    box.append(area, actions);
    this.add(box);
    this.form.hidden = true;
    area.focus();

    const finish = async (go: boolean) => {
      this.form.hidden = false;
      box.remove();
      if (go) {
        this.scratch = area.value;
        this.echo(`run scratch`);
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

  // `quiet` carries on a session that already says the machine started.
  private async start(file: { name: string; lucy: string; host: string }, quiet = false) {
    const result = await this.compile(file.lucy);
    if (!result) {
      this.print('It didn’t compile, so it isn’t running. Try edit.', 'muted');
      return;
    }
    const factory = factoriesOf(result.js).at(-1);
    if (!factory) {
      this.print('It compiled, but it has no states to run.', 'muted');
      return;
    }
    if (this.running) this.print(`${this.running.name} stopped.`, 'muted');
    this.stop();
    const name = machineName(factory) ?? file.name;
    const frame = runnerFrame(`${name}’s view`, 'console__frame');
    this.view.replaceChildren(frame);
    this.view.hidden = true;
    this.graph.replaceChildren();
    this.running = {
      name,
      events: machineEvents(file.lucy, machineName(factory)),
      state: '…',
      context: '{}',
      done: false,
      frame,
      js: result.js,
      host: file.host,
      factory,
    };
    this.machine.dataset.quiet = quiet ? 'yes' : '';
  }

  private stop() {
    if (!this.running) return;
    this.running.frame.remove();
    this.running = undefined;
    this.machine.hidden = true;
    this.graph.replaceChildren();
    this.view.replaceChildren();
  }

  private async machineCommand(command: string, text: string) {
    const running = this.running!;
    switch (command) {
      case 'exit':
      case 'stop':
        this.print(`${running.name} stopped.`, 'muted');
        this.stop();
        return;
      case 'state':
        this.print(`'${running.state}'${running.done ? ' (final)' : ''}`, 'live');
        return;
      case 'context':
        this.print(running.context);
        return;
      case 'events':
        this.print(running.events.join('  ') || 'It takes no events.');
        return;
      case 'help':
        this.print(`${running.name} is running. Type an event to send it, with data after it if you like (text or JSON).`);
        this.print(`events: ${running.events.join('  ') || 'none'}`);
        this.print('state, context, exit', 'muted');
        return;
    }
    const data = parseData(text.slice(command.length));
    running.frame.contentWindow?.postMessage({ type: 'send', event: data === undefined ? { type: command } : { type: command, data } }, '*');
    // Let the machine answer before the prompt comes back.
    await new Promise((resolve) => setTimeout(resolve, 60));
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
        this.machine.hidden = false;
        this.view.hidden = !message.hasView;
        if (this.machine.dataset.quiet !== 'yes') {
          this.print(
            `${running.name} started in '${message.state}'.` +
              (running.events.length ? ` Send it ${running.events.join(', ')}: type one, or tap it.` : ' It takes no events.') +
              ' exit stops it.',
            'live',
          );
        }
        this.machine.dataset.quiet = '';
        this.setPrompt();
        this.suggest();
        this.toEnd();
        break;
      case 'graph':
        this.drawGraph(message.graph);
        break;
      case 'event': {
        const what = !message.handled
          ? `${message.event} isn’t handled in '${message.state}'.`
          : message.changed
            ? `→ '${message.state}'${message.done ? ' (final)' : ''}`
            : `${message.event} changed nothing.`;
        this.print(what, message.handled && message.changed ? 'live' : 'muted');
        this.track(message);
        break;
      }
      case 'update':
        this.print(`on its own → '${message.state}'`, 'live');
        this.track(message);
        this.setPrompt();
        break;
      case 'log':
        this.print(message.text, message.kind === 'error' ? 'error' : 'muted');
        break;
      case 'error':
        this.print(message.message, 'error');
        break;
      case 'height':
        running.frame.style.height = `${Math.min(message.height, 200)}px`;
        break;
    }
  }

  private drawGraph(graph: Graph) {
    if (!this.running) return;
    const moves = graph.edges.some((edge) => edge.from !== edge.to);
    if (graph.states.length < 2 || !moves) {
      this.graph.hidden = true;
      return;
    }
    this.graph.hidden = false;
    this.running.diagram = new Diagram(graph);
    this.running.diagram.current(this.running.state);
    this.graph.replaceChildren(this.running.diagram.element);
    this.toEnd();
  }

  private track({ state, context, done }: { state: string; context: string; done: boolean }) {
    if (!this.running) return;
    this.running.state = state;
    this.running.context = context;
    this.running.done = done;
    this.running.diagram?.current(state);
  }
}

export function defineConsole() {
  if (!customElements.get('lucy-console')) customElements.define('lucy-console', Console);
}
