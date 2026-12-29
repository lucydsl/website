// What cell.lucy's machines use: every function is called with the
// machine's context, the event and the view's refs, as Lucy calls them.
// Some work out a value to assign or show, as Lucy names values but never
// computes them; the rest is what isn't the cell's state: the compiler,
// the editor's keys, localStorage, highlighting and the diagram.
import { encodeSource } from '../workbench/codec.ts';
import { machineEvents } from '../workbench/events.ts';
import { Diagram, type Graph } from './graph.ts';
import { codeHtml, compileLucy, compilerLoaded, factoriesOf, highlight, machineName, nextCount, parseData, postToFrame, stageDocument, type Compiled, type Diagnostic } from './kernel.ts';

// The parts of a context, an event and the refs these functions read. The
// machines' own types (cell.lucy.d.ts) type context as a record of
// unknowns.
type Context = Record<string, any>;
interface Event {
  type: string;
  data?: any;
}
type Refs = Record<string, any>;
type Fn<T> = (context: Context, event: Event, refs: Refs) => T;

// ----- The cell, as the server renders it ------------------------------------

// The names host.js exports, for its summary.
const exportsOf = (host: string) =>
  [...host.matchAll(/^export\s+(?:async\s+)?(?:const|let|function\*?)\s+([A-Za-z_$][\w$]*)/gm)].map((match) => match[1]);

const playground = (lucy: string, host: string) => `playground/#${encodeSource({ lucy, host })}`;

// The context a cell starts with, on the server and again in the browser,
// which has to start where the server's HTML is: what comes from its code
// (the constants are its inputs' defaults, in cell.lucy).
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
  };
}

// What the server shows highlighted: the code, as a <pre> shows it, its
// last newline dropped (under the textarea, sourceHtmlOf keeps it), and
// host.js. The browser keeps it until it highlights the code itself, so it
// isn't in the context the browser starts with.
export function cellHtml(context: ReturnType<typeof cellContext>) {
  return {
    sourceHtml: highlight(context.original.replace(/\n$/, ''), 'lucy'),
    hostHtml: highlight(context.host.replace(/\n$/, ''), 'js'),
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
export const hasKeptEdit: Fn<boolean> = (context, event, refs) => keptSource(context, event, refs) !== context.original;

// Keep the edit, or forget it when it's back to the original.
export const keep: Fn<void> = (context) => {
  try {
    if (context.source === context.original) localStorage.removeItem(storageKey(context));
    else localStorage.setItem(storageKey(context), context.source);
  } catch {
    // Private browsing, or full: the edit just isn't kept.
  }
};

export const unedited: Fn<boolean> = (context) => context.source === context.original;
export const playgroundOf: Fn<string> = (context) => new URL(playground(context.source, context.host), document.baseURI).href;

// The code, highlighted, under the textarea.
export const sourceHtmlOf: Fn<string> = (context) => codeHtml(context.source, 'lucy');

// The compiled output, highlighted while it's open.
export const jsHtmlOf: Fn<string | null> = (context, event, refs) => (refs.compiled?.open ? codeHtml(context.js, 'js') : null);
export const dtsHtmlOf: Fn<string | null> = (context, event, refs) => (refs.compiled?.open ? codeHtml(context.dts ?? '', 'ts') : null);

// The editor's textarea is sized by the code under it: keep it from
// scrolling inside itself.
export const scrollEditorHome: Fn<void> = (context, event, refs) => {
  refs.editor.scrollTop = refs.editor.scrollLeft = 0;
};

// After "reset", the editor.
export const focusEditor: Fn<void> = (context, event, refs) => refs.editor.focus();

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
export const diagnosticsOf: Fn<Problem[]> = (context, event) => problems(event.data);
export const warningsOf: Fn<Problem[]> = (context) => problems(context.result.warnings);
export const shouldRun: Fn<boolean> = (context) => Boolean(context.force) || context.result.js !== context.js;
export const resultHasNoFactory: Fn<boolean> = (context) => factoriesOf(context.result.js).length === 0;
export const summaryOf: Fn<string> = (context) => `compiled output · ${context.js.split('\n').length} lines of JavaScript`;

// The machine to run: the one picked, while it's still there, or the last.
export const factoryOf: Fn<string> = (context) => {
  const factories = factoriesOf(context.js);
  return factories.includes(context.factory) ? context.factory : (factories.at(-1) ?? '');
};
export const pickedFactory: Fn<string> = (context, event) => event.data?.target?.value ?? context.factory;

// ----- The report: the compiler's problems ------------------------------------

// A problem as a problem machine (cell.lucy) shows it.
interface Problem {
  severity: string;
  where: string;
  text: string;
}
const problems = (diagnostics: Diagnostic[]): Problem[] =>
  diagnostics.map(({ line, column, severity, message }) => ({
    severity,
    where: (line > 0 ? `${line}:${column + 1} ` : '') + severity,
    text: message,
  }));

// ----- A session: the machine, running ------------------------------------------

let frames = 0;
export const frameName: Fn<string> = () => `lucy-runner-${++frames}`;
export const stageDoc: Fn<string> = (context) => stageDocument(context.frame);

export const factoryListOf: Fn<string[]> = (context) => factoriesOf(context.js);
export const eventsOf: Fn<string[]> = (context) => machineEvents(context.source, machineName(context.factory));

export const noEventsText: Fn<string> = (context) => (context.events.length ? '' : 'no events');

export const isSingle: Fn<boolean> = (context) => context.factories.length < 2;
// The machines to pick from, when there's more than one.
export const optionsOf: Fn<{ value: string; label: string }[]> = (context) =>
  context.factories.length < 2 ? [] : context.factories.map((value: string) => ({ value, label: machineName(value) ?? 'the file’s machine' }));

// The runner says it's ready: give it the machine. And an event button's
// click: the event, with what's in the data field.
export const runInFrame: Fn<void> = (context, event, refs) =>
  postToFrame(refs.frame, { type: 'run', js: context.js, host: context.host, factory: context.factory });
export const post: Fn<void> = (context, event, refs) => {
  const data = parseData(context.dataText ?? '');
  postToFrame(refs.frame, { type: 'send', event: data === undefined ? { type: event.data } : { type: event.data, data } });
};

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

export const quotedState: Fn<string> = (context, event) => `'${report(event).state}'`;

// A change of state flashes: the animation is restarted by taking its
// class off and putting it back.
export const flash: Fn<void> = (context, event, refs) => {
  const state = refs.state as HTMLElement;
  state.classList.remove('cell__state--changed');
  void state.offsetWidth;
  state.classList.add('cell__state--changed');
};

// The diagram, for a machine with somewhere to go (graph.ts draws it), lit
// at the state the machine is in.
const moves = (graph?: Graph) => Boolean(graph && graph.states.length >= 2 && graph.edges.some((edge) => edge.from !== edge.to));
export const diagramOf: Fn<Diagram | null> = (context, event) => (moves(report(event).graph) ? new Diagram(report(event).graph!) : null);
export const noGraphOf: Fn<boolean> = (context, event) => !moves(report(event).graph);
export const lightDiagram: Fn<void> = (context) => context.diagram?.current(context.state);
export const frameStyleOf: Fn<string> = (context, event) => `height: ${Math.min(report(event).height ?? 0, 360)}px`;

export const startEntryText: Fn<string> = (context, event) => `starts in '${report(event).state}'`;
export const reactedKind: Fn<string> = (context, event) => (report(event).handled ? 'event' : 'ignored');
export const reactedText: Fn<string> = (context, event) => {
  const { handled, changed, state, event: name } = report(event);
  return `${name} ${!handled ? 'isn’t handled here' : changed ? `→ '${state}'` : 'changed nothing'}`;
};
export const updateText: Fn<string> = (context, event) => `on its own → '${report(event).state}'`;
export const logKind: Fn<string> = (context, event) => report(event).kind ?? 'note';
