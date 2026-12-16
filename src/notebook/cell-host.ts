// What cell.lucy's machines use: every function is called with the
// machine's context and the event, as Lucy calls them. Most only work out
// a value to assign or show, since a Lucy view shows keys and an assign
// can't hold a literal or an expression (Lucy: home#24). The rest is what
// isn't the cell's state: the compiler, the editor's keys and localStorage.
import { encodeSource } from '../workbench/codec.ts';
import { machineEvents } from '../workbench/events.ts';
import type { Graph } from './graph.ts';
import { compileLucy, compilerLoaded, factoriesOf, machineName, nextCount, parseData, stageDocument, type Compiled, type Diagnostic } from './kernel.ts';

// The parts of a context and an event these functions read. The machines'
// own types (cell.lucy.d.ts) type context as a record of unknowns.
type Context = Record<string, any>;
interface Event {
  type: string;
  data?: any;
}
type Fn<T> = (context: Context, event: Event) => T;

// ----- Constants -------------------------------------------------------------
// An assign takes a function, so a constant is one too.

export const yes: Fn<boolean> = () => true;
export const no: Fn<boolean> = () => false;
export const dash: Fn<string> = () => '–';
export const star: Fn<string> = () => '[*]';
export const bang: Fn<string> = () => '[!]';
export const notRunYet: Fn<string> = () => 'not run yet';
export const failedStatus: Fn<string> = () => 'didn’t compile';
export const stateClassOf: Fn<string> = () => 'cell__state';

// ----- The cell, as the server renders it ------------------------------------

// The names host.js exports, for its summary.
const exportsOf = (host: string) =>
  [...host.matchAll(/^export\s+(?:async\s+)?(?:const|let|function\*?)\s+([A-Za-z_$][\w$]*)/gm)].map((match) => match[1]);

const playground = (lucy: string, host: string) => `playground/#${encodeSource({ lucy, host })}`;

// The context a cell starts with, on the server and again in the browser,
// which has to start where the server's HTML is.
export function cellContext({ lucy, host = '' }: { lucy: string; host?: string }) {
  const original = lucy.replace(/\n*$/, '\n');
  const names = exportsOf(host);
  return {
    original,
    source: original,
    host,
    noHost: names.length === 0,
    hostSummary: `host.js · ${names.join(', ')}`,
    playground: playground(original, host),
    cellClass: 'cell',
    count: '[ ]',
    status: '',
    resetHidden: true,
    locked: true,
    outHidden: true,
    summary: 'compiled output',
    js: '',
    dts: '',
  };
}

// ----- Editing ---------------------------------------------------------------

// Edits are kept per page and per cell, by what the cell first said, so a
// changed example in the docs starts afresh.
function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}

const storageKey = (context: Context) => `lucy-cell:${location.pathname}:${hash(context.original)}`;

function stored(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export const keptSource: Fn<string> = (context) => stored(storageKey(context)) ?? context.original;

// Keep the edit, or forget it when it's back to the original.
export const keep: Fn<void> = (context) => {
  try {
    if (context.source === context.original) localStorage.removeItem(storageKey(context));
    else localStorage.setItem(storageKey(context), context.source);
  } catch {
    // Private browsing, or full: the edit just isn't kept.
  }
};

// The text of the element a DOM event came from: the editor, a data field.
export const textOf: Fn<string> = (context, event) => event.data?.target?.value ?? '';
export const originalOf: Fn<string> = (context) => context.original;
export const unedited: Fn<boolean> = (context) => context.source === context.original;
export const playgroundOf: Fn<string> = (context) => new URL(playground(context.source, context.host), document.baseURI).href;

// The cell's class, its modifiers worked out here, as an attribute is a
// key or text, not both (Lucy: home#29), and the flags are keys, not
// states (Lucy: home#26).
export const cellClassOf: Fn<string> = (context) =>
  ['cell', context.focused && 'cell--focused', context.failed && 'cell--error'].filter(Boolean).join(' ');

// The editor's textarea is sized by the code under it: keep it from
// scrolling inside itself.
export const scrollEditorHome: Fn<void> = (context, event) => {
  const input = event.data?.target as HTMLTextAreaElement | undefined;
  if (input) input.scrollTop = input.scrollLeft = 0;
};

// After "reset", the editor. The event is the button's click, so the
// editor is found from it (Lucy: home#18).
export const focusEditor: Fn<void> = (context, event) => {
  const button = event.data?.target as HTMLElement | undefined;
  button?.closest('.cell')?.querySelector<HTMLTextAreaElement>('.cell__input')?.focus();
};

// Shift+Enter runs the cell, as in a notebook.
export const isRunKey: Fn<boolean> = (context, event) => event.data?.key === 'Enter' && event.data.shiftKey;
export const preventDefault: Fn<void> = (context, event) => event.data?.preventDefault();

// Tab indents only once you're writing in the cell (you've typed or
// clicked in it), and not after Escape: tabbing through the page passes
// over cells without changing them.
export const writingAfterKey: Fn<boolean> = (context, event) => {
  const key = event.data?.key ?? '';
  if (key === 'Escape') return false;
  return Boolean(context.writing) || key.length === 1 || key === 'Backspace' || key === 'Delete';
};

// The editor's own keys: Tab indents, Enter keeps the line's indent.
export const editorKey: Fn<void> = (context, event) => {
  const key = event.data as KeyboardEvent;
  const input = key.target as HTMLTextAreaElement;
  if (key.key === 'Tab' && !key.shiftKey && context.writing) {
    key.preventDefault();
    input.setRangeText('  ', input.selectionStart, input.selectionEnd, 'end');
    input.dispatchEvent(new Event('input'));
  } else if (key.key === 'Enter' && !key.shiftKey) {
    const before = input.value.slice(0, input.selectionStart);
    const indent = /[^\n]*$/.exec(before)![0].match(/^\s*/)![0];
    const opens = /\{\s*$/.test(before) ? '  ' : '';
    key.preventDefault();
    input.setRangeText('\n' + indent + opens, input.selectionStart, input.selectionEnd, 'end');
    input.dispatchEvent(new Event('input'));
  }
};

// ----- Compiling -------------------------------------------------------------

export const compileCell: Fn<Promise<Compiled>> = (context) => compileLucy(context.source);
export const compilingStatus: Fn<string> = () => (compilerLoaded() ? 'compiling' : 'loading the compiler');
export const countText: Fn<string> = () => `[${nextCount()}]`;
export const compiledStatus: Fn<string> = (context) =>
  `${context.source !== context.original ? 'edited · ' : ''}compiled in ${context.result.took} ms`;
export const nothingToRun: Fn<string> = (context) => `${context.status} · no states to run`;

// The result of a compile is the invoke's data; its problems are what it threw.
export const diagnosticsOf: Fn<Diagnostic[]> = (context, event) => event.data;
export const warningsOf: Fn<Diagnostic[]> = (context) => context.result.warnings;
export const hasWarnings: Fn<boolean> = (context) => context.result.warnings.length > 0;
export const shouldRun: Fn<boolean> = (context) => Boolean(context.force) || context.result.js !== context.js;
export const resultHasNoFactory: Fn<boolean> = (context) => factoriesOf(context.result.js).length === 0;
export const jsOf: Fn<string> = (context) => context.result.js;
export const dtsOf: Fn<string> = (context) => context.result.dts;
export const summaryOf: Fn<string> = (context) => `compiled output · ${context.js.split('\n').length} lines of JavaScript`;

// The machine to run: the one picked, while it's still there, or the last.
export const factoryOf: Fn<string> = (context) => {
  const factories = factoriesOf(context.js);
  return factories.includes(context.factory) ? context.factory : (factories.at(-1) ?? '');
};
export const pickedFactory: Fn<string> = (context, event) => event.data?.target?.value ?? context.factory;

// ----- The report: the compiler's problems ------------------------------------

const index = (context: Context, key: string): number => context[key] ?? 0;
const problem = (context: Context): Diagnostic => context.diagnostics[index(context, 'index')];

export const moreProblems: Fn<boolean> = (context) => index(context, 'index') < context.diagnostics.length;
export const nextProblem: Fn<number> = (context) => index(context, 'index') + 1;
export const problemClass: Fn<string> = (context) => `cell__problem cell__problem--${problem(context).severity}`;
export const problemWhere: Fn<string> = (context) => {
  const { line, column, severity } = problem(context);
  return (line > 0 ? `${line}:${column + 1} ` : '') + severity;
};
export const problemText: Fn<string> = (context) => problem(context).message;

// ----- A session: the machine, running ------------------------------------------

let frames = 0;
export const frameName: Fn<string> = () => `lucy-runner-${++frames}`;
export const stageDoc: Fn<string> = (context) => stageDocument(context.frame);

export const factoryListOf: Fn<string[]> = (context) => factoriesOf(context.js);
export const eventsOf: Fn<string[]> = (context) => machineEvents(context.source, machineName(context.factory));

export const hasNoEvents: Fn<boolean> = (context) => context.events.length === 0;
export const noEventsText: Fn<string> = (context) => (context.events.length ? '' : 'no events');
export const moreEvents: Fn<boolean> = (context) => index(context, 'eventIndex') < context.events.length;
export const eventName: Fn<string> = (context) => context.events[index(context, 'eventIndex')];
export const nextEvent: Fn<number> = (context) => index(context, 'eventIndex') + 1;

export const isSingle: Fn<boolean> = (context) => context.factories.length < 2;
export const moreOptions: Fn<boolean> = (context) => !isSingle(context, { type: '' }) && index(context, 'optionIndex') < context.factories.length;
const option = (context: Context): string => context.factories[index(context, 'optionIndex')];
export const optionValue: Fn<string> = (context) => option(context);
export const optionLabel: Fn<string> = (context) => machineName(option(context)) ?? 'the file’s machine';
export const optionSelected: Fn<boolean> = (context) => option(context) === context.factory;
export const nextOption: Fn<number> = (context) => index(context, 'optionIndex') + 1;

// What the runner says: the event's data is its message.
interface Report {
  state?: string;
  done?: boolean;
  hasView?: boolean;
  handled?: boolean;
  changed?: boolean;
  event?: string;
  graph?: Graph;
  kind?: string;
  text?: string;
  message?: string;
  height?: number;
}
const report = (event: Event): Report => event.data ?? {};

export const hasNoState: Fn<boolean> = (context, event) => report(event).state === undefined;
export const stateOf: Fn<string> = (context, event) => report(event).state ?? '';
export const quotedState: Fn<string> = (context, event) => `'${report(event).state}'`;
export const notDoneOf: Fn<boolean> = (context, event) => !report(event).done;
export const noViewOf: Fn<boolean> = (context, event) => !report(event).hasView;

// A change of state flashes. Setting the same class again wouldn't restart
// the animation, and there's no reaching the element (Lucy: home#18), so
// it alternates between two that animate alike.
export const flashClass: Fn<string> = (context) =>
  context.stateClass?.endsWith('--changed') ? 'cell__state cell__state--changed-again' : 'cell__state cell__state--changed';

// The diagram, for a machine with somewhere to go (elements.ts draws it).
const moves = (graph?: Graph) => Boolean(graph && graph.states.length >= 2 && graph.edges.some((edge) => edge.from !== edge.to));
export const graphOf: Fn<string | null> = (context, event) => (moves(report(event).graph) ? JSON.stringify(report(event).graph) : null);
export const noGraphOf: Fn<boolean> = (context, event) => !moves(report(event).graph);
export const frameStyleOf: Fn<string> = (context, event) => `height: ${Math.min(report(event).height ?? 0, 360)}px`;

const entryClass = (kind: string) => `cell__entry cell__entry--${kind}`;
export const startEntryClass: Fn<string> = () => entryClass('start');
export const startEntryText: Fn<string> = (context, event) => `starts in '${report(event).state}'`;
export const reactedClass: Fn<string> = (context, event) => entryClass(report(event).handled ? 'event' : 'ignored');
export const reactedText: Fn<string> = (context, event) => {
  const { handled, changed, state, event: name } = report(event);
  return `${name} ${!handled ? 'isn’t handled here' : changed ? `→ '${state}'` : 'changed nothing'}`;
};
export const updateClass: Fn<string> = () => entryClass('self');
export const updateText: Fn<string> = (context, event) => `on its own → '${report(event).state}'`;
export const logClass: Fn<string> = (context, event) => entryClass(report(event).kind ?? 'note');
export const logText: Fn<string> = (context, event) => report(event).text ?? '';
export const crashClass: Fn<string> = () => entryClass('error');
export const crashText: Fn<string> = (context, event) => report(event).message ?? '';

// An event button's click: its name, with what's in the data field.
export const outgoing: Fn<{ type: string; data?: unknown }> = (context, event) => {
  const data = parseData(context.dataText ?? '');
  return data === undefined ? { type: event.data } : { type: event.data, data };
};
