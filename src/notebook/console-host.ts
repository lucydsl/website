// What console.lucy's machines use, called with (context, event) as Lucy
// calls them. The commands themselves are here, in plain JavaScript:
// `execute` works out what a line prints and what it does to the console
// (an effect: run a machine, stop it, edit, clear, send it an event, go to
// a page), and the machine prints it and does it. The rest are the small
// functions a Lucy assign or guard needs for each value (Lucy: home#24).
import { encodeSource } from '../workbench/codec.ts';
import { examples, exampleById } from '../workbench/examples.ts';
import { machineEvents } from '../workbench/events.ts';
import type { Graph } from './graph.ts';
import {
  advanceCount as advance,
  compileLucy,
  compilerLoaded,
  factoriesOf,
  loadCompiler,
  machineName,
  nextCount,
  parseData,
  stageDocument,
  type Compiled,
  type Diagnostic,
} from './kernel.ts';
import { defineElements } from './elements.ts';

// The code lines are <lucy-code>: defined before the console's machine
// makes any, so they're highlighted as they're put in.
if (typeof customElements !== 'undefined') defineElements();

type Context = Record<string, any>;
interface Event {
  type: string;
  data?: any;
}
type Fn<T> = (context: Context, event: Event) => T;

// ----- Constants -------------------------------------------------------------

export const yes: Fn<boolean> = () => true;
export const no: Fn<boolean> = () => false;
export const none: Fn<null> = () => null;
export const empty: Fn<string> = () => '';
export const zero: Fn<number> = () => 0;
export const noLines: Fn<Line[]> = () => [];
export const needsScript: Fn<string> = () => 'needs JavaScript';
export const toggleName: Fn<string> = () => 'toggle';
export const toggleState: Fn<string> = () => "'disabled'";
export const livePlaceholder: Fn<string> = () => 'type a command, or tap one below';
export const loadingStatus: Fn<string> = () => 'loading the compiler';
export const readyStatus: Fn<string> = () => 'ready';
export const toolCommand: Fn<string> = () => 'help';
export const scratchRun: Fn<string> = () => 'run scratch';

// Where the machine is: the server renders it, the browser runs it.
export const onServer: Fn<boolean> = () => typeof document === 'undefined';
export const inBrowser: Fn<boolean> = () => typeof document !== 'undefined';

// The session so far, as rendered, counts.
export const advanceCount: Fn<void> = () => advance(2);

// An actor that tells the console when the compiler has loaded.
export function compilerLoader({ parent }: { parent: { send(event: { type: string }): void } }) {
  return {
    state: 'loading',
    context: {},
    start() {
      loadCompiler().then(() => parent.send({ type: 'compilerReady' }));
      return this;
    },
    stop() {},
    send() {},
    subscribe: () => () => {},
  };
}

// ----- Lines -----------------------------------------------------------------

type Tone = 'plain' | 'muted' | 'live' | 'error' | 'warning';
export type Line =
  | { kind: 'out'; tone: Tone; text: string }
  | { kind: 'code'; lang: 'lucy' | 'js' | 'ts'; text: string }
  | { kind: 'entry'; count: string; name: string; state: string; plain: boolean; text: string }
  | { kind: 'intro' };

const out = (text: string, tone: Tone = 'plain'): Line => ({ kind: 'out', tone, text });
const code = (text: string, lang: 'lucy' | 'js' | 'ts'): Line => ({ kind: 'code', lang, text: text.replace(/\n$/, '') });
const lineClass = (line: Line) => (line.kind === 'out' && line.tone !== 'plain' ? `console__out console__out--${line.tone}` : 'console__out');

// What's printed is the event's data.
const item = (event: Event): Line => event.data;
export const isCodeLine: Fn<boolean> = (context, event) => item(event).kind === 'code';
export const isEntryLine: Fn<boolean> = (context, event) => item(event).kind === 'entry';
export const itemText: Fn<string> = (context, event) => (item(event) as { text: string }).text;
export const itemClass: Fn<string> = (context, event) => lineClass(item(event));
export const itemLang: Fn<string> = (context, event) => (item(event) as { lang: string }).lang;
export const itemCount: Fn<string> = (context, event) => (item(event) as { count: string }).count;
export const itemName: Fn<string> = (context, event) => (item(event) as { name: string }).name;
export const itemState: Fn<string> = (context, event) => (item(event) as { state: string }).state;
export const itemPlain: Fn<boolean> = (context, event) => (item(event) as { plain: boolean }).plain;

// The first screen's lines: looking at the toggle, then running it.
export const openingLines: Fn<Line[]> = (context) => {
  const toggle = { name: '', state: '', plain: true };
  return [
    { kind: 'intro' },
    { kind: 'entry', count: '[1]', ...toggle, text: 'cat toggle' },
    code(context.toggle, 'lucy'),
    { kind: 'entry', count: '[2]', ...toggle, text: 'run toggle' },
    out("toggle started in 'disabled'. Send it toggle: type it, or tap it. exit stops it.", 'live'),
  ];
};
const opening = (context: Context): Line => context.opening[context.openingIndex ?? 0];
export const moreOpening: Fn<boolean> = (context) => (context.openingIndex ?? 0) < context.opening.length;
export const nextOpening: Fn<number> = (context) => (context.openingIndex ?? 0) + 1;
export const openingIsIntro: Fn<boolean> = (context) => moreOpening(context, { type: '' }) && opening(context).kind === 'intro';
export const openingIsEntry: Fn<boolean> = (context) => moreOpening(context, { type: '' }) && opening(context).kind === 'entry';
export const openingIsCode: Fn<boolean> = (context) => moreOpening(context, { type: '' }) && opening(context).kind === 'code';
export const openingText: Fn<string> = (context) => (opening(context) as { text: string }).text;
export const openingClass: Fn<string> = (context) => lineClass(opening(context));
export const openingLang: Fn<string> = (context) => (opening(context) as { lang: string }).lang;
export const openingCount: Fn<string> = (context) => (opening(context) as { count: string }).count;
export const openingName: Fn<string> = (context) => (opening(context) as { name: string }).name;
export const openingState: Fn<string> = (context) => (opening(context) as { state: string }).state;
export const openingPlain: Fn<boolean> = (context) => (opening(context) as { plain: boolean }).plain;

// A command, as typed, at the prompt as it is.
export const echoLine: Fn<Line> = (context) => ({
  kind: 'entry',
  count: `[${nextCount()}]`,
  name: context.runningName ?? '',
  state: context.runningState ?? '',
  plain: Boolean(context.notRunning),
  text: context.command,
});

// ----- Keys --------------------------------------------------------------------

interface Key {
  label: string;
  className: string;
}
const key = (label: string, event = false): Key => ({ label, className: event ? 'console__key console__key--event' : 'console__key' });
export const shellKeys: Fn<Key[]> = () =>
  ['help', 'ls', 'run counter', 'run light', 'run kettle', 'cat todos', 'lucyc toggle', 'edit'].map((label) => key(label));
export const runningKeys: Fn<Key[]> = (context) => [
  ...(context.events ?? ['toggle']).map((name: string) => key(name, true)),
  key('state'),
  key('context'),
  key('exit'),
];
const keyAt = (context: Context): Key => context.keys[context.keyIndex ?? 0];
export const moreKeys: Fn<boolean> = (context) => (context.keyIndex ?? 0) < context.keys.length;
export const keyLabel: Fn<string> = (context) => keyAt(context).label;
export const keyClass: Fn<string> = (context) => keyAt(context).className;
export const nextKey: Fn<number> = (context) => (context.keyIndex ?? 0) + 1;

// ----- The prompt ----------------------------------------------------------------

export const preventDefault: Fn<void> = (context, event) => event.data?.preventDefault?.();
const promptText = (event: Event): string => {
  const form = event.data?.target as HTMLFormElement | undefined;
  return form?.querySelector?.('input')?.value ?? '';
};
export const isBlank: Fn<boolean> = (context, event) => !promptText(event).trim();
export const typedCommand: Fn<string> = (context, event) => promptText(event).trim();
export const pressedCommand: Fn<string> = (context, event) => String(event.data);
export const withCommand: Fn<string[]> = (context) => [...(context.history ?? []), context.command];

// Up and Down recall commands.
const history = (context: Context): string[] => context.history ?? [];
export const isHistoryKey: Fn<boolean> = (context, event) =>
  (event.data?.key === 'ArrowUp' || event.data?.key === 'ArrowDown') && history(context).length > 0;
export const backAfterKey: Fn<number> = (context, event) =>
  Math.max(0, Math.min(history(context).length, (context.back ?? 0) + (event.data.key === 'ArrowUp' ? 1 : -1)));
export const recalled: Fn<string> = (context) => {
  const list = history(context);
  return context.back === 0 ? '' : list[list.length - context.back];
};

export const isClearKey: Fn<boolean> = (context, event) => event.data?.key === 'l' && event.data.ctrlKey;

// Tab completes; on an empty line it moves on, as Tab should.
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

function matchesOf(context: Context, value: string): { words: string[]; matches: string[] } {
  const words = value.split(/\s+/);
  const last = words.at(-1) ?? '';
  const pool = !context.notRunning && words.length <= 1
    ? [...(context.events ?? []), 'state', 'context', 'exit', ...shellCommands]
    : words.length <= 1
      ? [...commands.map(([usage]) => usage.split(' ')[0]), 'help']
      : words[0] === 'docs' || words[0] === 'man'
        ? Object.keys(manual)
        : [...examples.map((example) => example.id), 'scratch'];
  return { words, matches: [...new Set(pool.filter((word) => word.startsWith(last)))] };
}
const tabValue = (event: Event): string | undefined =>
  event.data?.key === 'Tab' ? (event.data.target as HTMLInputElement).value : undefined;
export const completesOne: Fn<boolean> = (context, event) => {
  const value = tabValue(event);
  return Boolean(value?.trim()) && matchesOf(context, value!).matches.length === 1;
};
export const completesMany: Fn<boolean> = (context, event) => {
  const value = tabValue(event);
  return Boolean(value?.trim()) && matchesOf(context, value!).matches.length > 1;
};
export const completed: Fn<string> = (context, event) => {
  const { words, matches } = matchesOf(context, tabValue(event)!);
  words[words.length - 1] = matches[0];
  return words.join(' ') + ' ';
};
export const matchesLine: Fn<Line> = (context, event) => out(matchesOf(context, tabValue(event)!).matches.join('  '), 'muted');

// ----- Commands ------------------------------------------------------------------

type Effect =
  | { type: 'run'; name: string; js: string; host: string; factory: string; events: string[]; quiet: boolean }
  | { type: 'stop' }
  | { type: 'edit'; name: string; lucy: string; host: string }
  | { type: 'clear' }
  | { type: 'send'; event: { type: string; data?: unknown } }
  | { type: 'go'; href: string };

interface Result {
  lines: Line[];
  effect?: Effect;
}

const TEMPLATE = `initial state idle {
  go => busy
}

state busy {
  done => idle
}
`;

interface File {
  name: string;
  lucy: string;
  host: string;
}

function source(context: Context, name: string | undefined, lines: Line[]): File | undefined {
  const id = (name ?? '').replace(/\.lucy$/, '');
  if (id === 'scratch') return { name: 'scratch', lucy: context.scratch ?? TEMPLATE, host: context.scratchHost ?? '' };
  const example = exampleById(id);
  if (!example) {
    lines.push(out(name ? `There’s no machine called ${name}. ls lists them.` : 'Which one? ls lists them.', 'error'));
    return undefined;
  }
  return { name: example.id, lucy: example.lucy, host: example.host };
}

function problems(diagnostics: Diagnostic[], lines: Line[]) {
  for (const diagnostic of diagnostics) {
    const where = diagnostic.line > 0 ? `${diagnostic.line}:${diagnostic.column + 1} ` : '';
    lines.push(out(`${where}${diagnostic.severity}: ${diagnostic.message}`, diagnostic.severity === 'error' ? 'error' : 'warning'));
  }
}

async function compile(lucy: string, lines: Line[], format: 'js' | 'ts' = 'js'): Promise<Compiled | undefined> {
  try {
    const result = await compileLucy(lucy, format);
    problems(result.warnings, lines);
    return result;
  } catch (diagnostics) {
    problems(diagnostics as Diagnostic[], lines);
    return undefined;
  }
}

// `quiet` carries on a session that already says the machine started.
async function start(context: Context, file: File, lines: Line[], quiet = false): Promise<Effect | undefined> {
  const result = await compile(file.lucy, lines);
  if (!result) {
    lines.push(out('It didn’t compile, so it isn’t running. Try edit.', 'muted'));
    return undefined;
  }
  const factory = factoriesOf(result.js).at(-1);
  if (!factory) {
    lines.push(out('It compiled, but it has no states to run.', 'muted'));
    return undefined;
  }
  if (!context.notRunning && context.runningName && !quiet) lines.push(out(`${context.runningName} stopped.`, 'muted'));
  const name = machineName(factory) ?? file.name;
  return { type: 'run', name, js: result.js, host: file.host, factory, events: machineEvents(file.lucy, machineName(factory)), quiet };
}

async function shellCommand(context: Context, command: string, args: string[]): Promise<Result> {
  const lines: Line[] = [];
  switch (command) {
    case 'help':
    case '?':
      for (const [usage, what] of commands) lines.push(out(`${usage.padEnd(26)} ${what}`));
      lines.push(out('Up and Down recall commands; Tab completes.', 'muted'));
      break;
    case 'ls':
      for (const example of examples) lines.push(out(`${example.id.padEnd(10)} ${example.hint}`));
      lines.push(out(`${'scratch'.padEnd(10)} Yours: write it with edit.`, 'muted'));
      break;
    case 'cat': {
      const file = source(context, args[0], lines);
      if (file) lines.push(code(file.lucy, 'lucy'));
      break;
    }
    case 'lucyc':
    case 'compile': {
      const flags = args.filter((arg) => arg.startsWith('-'));
      const file = source(context, args.find((arg) => !arg.startsWith('-')), lines);
      if (!file) break;
      const ts = flags.includes('--ts');
      const result = await compile(file.lucy, lines, ts ? 'ts' : 'js');
      if (!result) break;
      if (flags.includes('--dts')) lines.push(code(result.dts, 'ts'));
      else lines.push(code(ts ? result.ts! : result.js, ts ? 'ts' : 'js'));
      lines.push(out(`${file.name}.lucy compiled in ${result.took} ms.`, 'muted'));
      break;
    }
    case 'run': {
      const file = source(context, args[0], lines);
      if (file) return { lines, effect: await start(context, file, lines) };
      break;
    }
    case 'edit': {
      const file = args[0] ? source(context, args[0], lines) : { name: 'scratch', lucy: context.scratch ?? TEMPLATE, host: '' };
      if (file) return { lines, effect: { type: 'edit', ...file } };
      break;
    }
    case 'open': {
      const file = source(context, args[0], lines);
      if (file) {
        lines.push(out('Opening it in the playground…', 'muted'));
        return { lines, effect: { type: 'go', href: `playground/#${encodeSource({ lucy: file.lucy, host: file.host })}` } };
      }
      break;
    }
    case 'docs':
    case 'man': {
      const topic = args[0];
      if (!topic) {
        for (const [name, page] of Object.entries(manual)) lines.push(out(`docs ${name.padEnd(13)} ${page.what}`));
      } else if (manual[topic]) {
        lines.push(out('Opening it…', 'muted'));
        return { lines, effect: { type: 'go', href: manual[topic].href } };
      } else {
        lines.push(out(`There’s no page about ${topic}. docs lists them.`, 'error'));
      }
      break;
    }
    case 'install':
      lines.push(
        out('# the compiler, lucyc', 'muted'),
        out('curl -sSf https://lucy.spooky.click/install.sh | bash'),
        out('# the same compiler as WebAssembly, for Node.js and the browser', 'muted'),
        out('npm install @lucy/liblucy'),
        out('# .lucy imports in Vite; machines as Astro components', 'muted'),
        out('npm install @lucy/vite --save-dev'),
        out('npm install @lucy/astro'),
      );
      break;
    case 'clear':
      return { lines, effect: { type: 'clear' } };
    case 'exit':
      lines.push(out('No machine is running.', 'muted'));
      break;
    default:
      lines.push(out(`There’s no command ${command}. help lists them.`, 'error'));
  }
  return { lines };
}

function machineCommand(context: Context, command: string, text: string): Result {
  const name = context.runningName;
  const events: string[] = context.events ?? [];
  switch (command) {
    case 'exit':
    case 'stop':
      return { lines: [out(`${name} stopped.`, 'muted')], effect: { type: 'stop' } };
    case 'state':
      return { lines: [out(`${context.runningState}${context.machineDone ? ' (final)' : ''}`, 'live')] };
    case 'context':
      return { lines: [out(context.machineContext ?? '{}')] };
    case 'events':
      return { lines: [out(events.join('  ') || 'It takes no events.')] };
    case 'help':
      return {
        lines: [
          out(`${name} is running. Type an event to send it, with data after it if you like (text or JSON).`),
          out(`events: ${events.join('  ') || 'none'}`),
          out('state, context, exit', 'muted'),
        ],
      };
  }
  const data = parseData(text.slice(command.length));
  return { lines: [], effect: { type: 'send', event: data === undefined ? { type: command } : { type: command, data } } };
}

// A command: while a machine runs, what you type is sent to it, unless
// it's a command (and not one of its events): `run counter` runs the
// counter.
export const executeCommand: Fn<Promise<Result>> = async (context) => {
  const text: string = context.command;
  const [command, ...args] = text.split(/\s+/);
  const running = !context.notRunning;
  const shell = running && shellCommands.has(command) && !(context.events ?? []).includes(command);
  if (running && !shell) return machineCommand(context, command, text);
  return shellCommand(context, command, args);
};

// The session ends with `run toggle`: carry it on, live, so the toggle is
// there to press.
export const startToggle: Fn<Promise<Result>> = async (context) => {
  const toggle = exampleById('toggle')!;
  const lines: Line[] = [];
  const effect = await start(context, { name: 'toggle', lucy: toggle.lucy, host: toggle.host }, lines, true);
  return { lines, effect };
};

export const failedResult: Fn<Result> = (context, event) => ({ lines: [out(String(event.data?.message ?? event.data), 'error')] });

const result = (context: Context): Result => context.result;
export const moreLines: Fn<boolean> = (context) => (context.lineIndex ?? 0) < result(context).lines.length;
export const nextLine: Fn<Line> = (context) => result(context).lines[context.lineIndex ?? 0];
export const nextLineIndex: Fn<number> = (context) => (context.lineIndex ?? 0) + 1;

const effect = (context: Context) => result(context).effect;
export const isRunEffect: Fn<boolean> = (context) => effect(context)?.type === 'run';
export const isStopEffect: Fn<boolean> = (context) => effect(context)?.type === 'stop';
export const isEditEffect: Fn<boolean> = (context) => effect(context)?.type === 'edit';
export const isClearEffect: Fn<boolean> = (context) => effect(context)?.type === 'clear';
export const isSendEffect: Fn<boolean> = (context) => effect(context)?.type === 'send';
export const isGoEffect: Fn<boolean> = (context) => effect(context)?.type === 'go';

type Of<T extends Effect['type']> = Extract<Effect, { type: T }>;
const run = (context: Context) => effect(context) as Of<'run'>;
export const effectName: Fn<string> = (context) => run(context).name;
export const effectEvents: Fn<string[]> = (context) => run(context).events;
export const effectQuiet: Fn<boolean> = (context) => run(context).quiet;
// Until it starts: '…', or, carrying on the session, what the prompt says.
export const effectState: Fn<string> = (context) => (run(context).quiet ? context.runningState : '…');
export const effectJs: Fn<string> = (context) => run(context).js;
export const effectHost: Fn<string> = (context) => run(context).host;
export const effectFactory: Fn<string> = (context) => run(context).factory;
export const effectEvent: Fn<unknown> = (context) => (effect(context) as Of<'send'>).event;
export const navigate: Fn<void> = (context) => {
  location.href = new URL((effect(context) as Of<'go'>).href, document.baseURI).href;
};

let frames = 0;
export const frameName: Fn<string> = () => `lucy-console-${++frames}`;
export const stageDoc: Fn<string> = (context) => stageDocument(context.frame);
export const frameTitleOf: Fn<string> = (context) => `${context.runningName}’s view`;

// ----- The editor ------------------------------------------------------------------

const edit = (context: Context) => effect(context) as Of<'edit'>;
export const draftOf: Fn<string> = (context) => edit(context).lucy;
export const draftRowsOf: Fn<number> = (context) => Math.min(14, Math.max(6, edit(context).lucy.split('\n').length + 1));
export const draftLabelOf: Fn<string> = (context) => `Lucy source of ${edit(context).name}. Ctrl+Enter runs it; Escape cancels.`;
export const editHostOf: Fn<string> = (context) => edit(context).host;
export const textOf: Fn<string> = (context, event) => event.data?.target?.value ?? '';
export const draftText: Fn<string> = (context) => context.draft;
export const draftHostOf: Fn<string> = (context) => context.draftHost ?? '';
export const draftCode: Fn<Line> = (context) => code(context.draft, 'lucy');

export const isRunDraftKey: Fn<boolean> = (context, event) => event.data?.key === 'Enter' && (event.data.ctrlKey || event.data.metaKey);
export const isCancelDraftKey: Fn<boolean> = (context, event) => event.data?.key === 'Escape';
export const isIndentKey: Fn<boolean> = (context, event) => event.data?.key === 'Tab' && !event.data.shiftKey;
export const indent: Fn<void> = (context, event) => {
  const area = event.data.target as HTMLTextAreaElement;
  area.setRangeText('  ', area.selectionStart, area.selectionEnd, 'end');
  area.dispatchEvent(new Event('input'));
};

// The console has no way to reach its own elements, so these find them in
// the page, where there's one console (Lucy: home#18).
export const focusDraft: Fn<void> = () => document.querySelector<HTMLTextAreaElement>('.console__textarea')?.focus();
export const focusPrompt: Fn<void> = () => document.querySelector<HTMLInputElement>('.console__input')?.focus();

// ----- The machine, running ---------------------------------------------------------

interface Report {
  state?: string;
  done?: boolean;
  hasView?: boolean;
  handled?: boolean;
  changed?: boolean;
  event?: string;
  context?: string;
  graph?: Graph;
  kind?: string;
  text?: string;
  message?: string;
  height?: number;
}
const report = (event: Event): Report => event.data ?? {};

export const isQuiet: Fn<boolean> = (context) => Boolean(context.quiet);
export const quotedState: Fn<string> = (context, event) => `'${report(event).state}'`;
export const stateOf: Fn<string> = (context, event) => report(event).state ?? '';
export const contextOf: Fn<string> = (context, event) => report(event).context ?? '{}';
export const doneOf: Fn<boolean> = (context, event) => Boolean(report(event).done);
export const noViewOf: Fn<boolean> = (context, event) => !report(event).hasView;
const moves = (graph?: Graph) => Boolean(graph && graph.states.length >= 2 && graph.edges.some((edge) => edge.from !== edge.to));
export const graphOf: Fn<string | null> = (context, event) => (moves(report(event).graph) ? JSON.stringify(report(event).graph) : null);
export const noGraphOf: Fn<boolean> = (context, event) => !moves(report(event).graph);
export const frameStyleOf: Fn<string> = (context, event) => `height: ${Math.min(report(event).height ?? 0, 200)}px`;

export const startedLine: Fn<Line> = (context, event) => {
  const events: string[] = context.events ?? [];
  return out(
    `${context.runningName} started in '${report(event).state}'.` +
      (events.length ? ` Send it ${events.join(', ')}: type one, or tap it.` : ' It takes no events.') +
      ' exit stops it.',
    'live',
  );
};
export const reactedLine: Fn<Line> = (context, event) => {
  const { handled, changed, state, done, event: name } = report(event);
  const what = !handled
    ? `${name} isn’t handled in '${state}'.`
    : changed
      ? `→ '${state}'${done ? ' (final)' : ''}`
      : `${name} changed nothing.`;
  return out(what, handled && changed ? 'live' : 'muted');
};
export const updateLine: Fn<Line> = (context, event) => out(`on its own → '${report(event).state}'`, 'live');
export const logLine: Fn<Line> = (context, event) => out(report(event).text ?? '', report(event).kind === 'error' ? 'error' : 'muted');
export const crashLine: Fn<Line> = (context, event) => out(report(event).message ?? '', 'error');
