// What workbench.lucy's machines use, called with (context, event) as Lucy
// calls them: the compiler, the address, the clipboard, the editor's keys,
// and the small functions that work out a value to assign, as Lucy names
// values but never computes them.
import { decodeHash, encodeSource } from './codec.ts';
import { examples, exampleById, type Example } from './examples.ts';
import { machineEvents } from './events.ts';
import type { Graph } from '../notebook/graph.ts';
import { factoriesOf, loadCompiler, machineName, parseData, problemsOf, stageDocument, type Diagnostic } from '../notebook/kernel.ts';

type Context = Record<string, any>;
interface Event {
  type: string;
  data?: any;
}
type Fn<T> = (context: Context, event: Event) => T;

// Where the machine is: the server renders it, the browser runs it.
export const inBrowser: Fn<boolean> = () => typeof document !== 'undefined';

// ----- As the server renders it ----------------------------------------------

// The context the workbench starts with, on the server and again in the
// browser, which has to start where the server's HTML is: what comes from
// the example (the constants are its inputs' defaults, in workbench.lucy).
export function workbenchContext({ example: id = 'toggle', full = false }: { example?: string; full?: boolean }, compiled: { js: string; dts: string; ts: string }) {
  const example = exampleById(id) ?? examples[0];
  const files = { lucy: example.lucy, host: example.host };
  const tabs = (selected: string, names: string[]) =>
    Object.fromEntries(
      names.flatMap((name) => {
        const key = name[0].toUpperCase() + name.slice(1);
        return [
          [`selected${key}`, String(name === selected)],
          [`class${key}`, name === selected ? 'workbench__tab workbench__tab--active' : 'workbench__tab'],
          [`hide${key}`, name !== selected],
        ];
      }),
    );
  return {
    full,
    workbenchClass: full ? 'workbench workbench--full' : 'workbench',
    panesClass: full ? 'workbench__panes workbench__panes--full' : 'workbench__panes',
    exampleList: examples.map(({ id, title }) => ({ id, title })),
    example: example.id,
    hint: example.hint,
    ...files,
    lucyLines: lineNumbers(files.lucy),
    hostLines: lineNumbers(files.host),
    ...tabs('lucy', ['lucy', 'host']),
    ...tabs('js', ['run', 'js', 'dts', 'ts']),
    ...compiled,
  };
}

export const examplesOf: Fn<{ value: string; title: string; selected: boolean }[]> = (context) =>
  context.exampleList.map(({ id, title }: { id: string; title: string }) => ({ value: id, title, selected: id === context.example }));

// ----- Loading -----------------------------------------------------------------

// What the address asks for, if it's something to load: an example, or
// source of your own.
type Loaded = Example & { custom: boolean };
function fromHash(): Loaded | undefined {
  const wanted = decodeHash(location.hash);
  if (!wanted) return undefined;
  if ('example' in wanted) {
    const example = exampleById(wanted.example);
    return example && { ...example, custom: false };
  }
  return { ...wanted, id: '', title: 'Your machine', hint: 'From a link. Edit it as you like.', custom: true };
}
const loaded = (context: Context): Loaded => fromHash() ?? { ...(exampleById(context.example) ?? examples[0]), custom: false };

export const isNotCustom: Fn<boolean> = (context) => !loaded(context).custom;
export const loadedLucy: Fn<string> = (context) => loaded(context).lucy;
export const loadedHost: Fn<string> = (context) => loaded(context).host;
export const loadedExample: Fn<string> = (context) => loaded(context).id;
export const loadedHint: Fn<string> = (context) => loaded(context).hint;

export const hashLoads: Fn<boolean> = () => fromHash() !== undefined;
export const hashIsNotCustom: Fn<boolean> = () => !fromHash()!.custom;
export const hashLucy: Fn<string> = () => fromHash()!.lucy;
export const hashHost: Fn<string> = () => fromHash()!.host;
export const hashExample: Fn<string> = () => fromHash()!.id;
export const hashHint: Fn<string> = () => fromHash()!.hint;

// An actor that tells the workbench when the address's hash changes.
export function hashWatcher({ parent }: { parent: { send(event: { type: string }): void } }) {
  const changed = () => parent.send({ type: 'hashChanged' });
  return {
    state: 'watching',
    context: {},
    start() {
      addEventListener('hashchange', changed);
      return this;
    },
    stop() {
      removeEventListener('hashchange', changed);
    },
    send() {},
    subscribe: () => () => {},
  };
}

// A link to an example elsewhere on the page scrolls to the workbench.
// There's one workbench on a page, found there (Lucy: home#18).
export const showWorkbench: Fn<void> = () =>
  document.querySelector('.workbench')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

const picked = (event: Event): Example => exampleById(event.data?.target?.value) ?? examples[0];
export const pickedExample: Fn<string> = (context, event) => picked(event).id;
export const pickedLucy: Fn<string> = (context, event) => picked(event).lucy;
export const pickedHost: Fn<string> = (context, event) => picked(event).host;
export const pickedHint: Fn<string> = (context, event) => picked(event).hint;

// The playground keeps what's in the editor in the address.
export const keepExampleInAddress: Fn<void> = (context) => {
  if (context.full) history.replaceState(null, '', location.pathname + `#example=${context.example}`);
};
export const keepSourceInAddress: Fn<void> = (context) => {
  if (context.full) history.replaceState(null, '', location.pathname + '#' + encodeSource({ lucy: context.lucy, host: context.host }));
};

// ----- The editor ----------------------------------------------------------------

const lineNumbers = (code: string) => Array.from({ length: code.split('\n').length }, (_, i) => i + 1).join('\n');
export const lucyLinesOf: Fn<string> = (context) => lineNumbers(context.lucy);
export const hostLinesOf: Fn<string> = (context) => lineNumbers(context.host);

// The highlighted code, the marks and the line numbers follow the
// textarea as it scrolls.
const scroller = (event: Event) => event.data.target as HTMLTextAreaElement;
export const shiftOf: Fn<string> = (context, event) => `transform: translate(${-scroller(event).scrollLeft}px, ${-scroller(event).scrollTop}px)`;
export const gutterShiftOf: Fn<string> = (context, event) => `transform: translateY(${-scroller(event).scrollTop}px)`;
export const marksShiftOf: Fn<string> = (context, event) => `transform: translateY(${-scroller(event).scrollTop}px)`;

// Tab indents (two spaces); Escape then Tab leaves, as in most editors.
// Enter keeps the indentation of the line above.
export const editorKey: Fn<void> = (context, event) => {
  const key = event.data as KeyboardEvent;
  const input = key.target as HTMLTextAreaElement;
  if (key.key === 'Tab' && !key.shiftKey && !input.dataset.escaped) {
    key.preventDefault();
    input.setRangeText('  ', input.selectionStart, input.selectionEnd, 'end');
    input.dispatchEvent(new Event('input'));
  } else if (key.key === 'Enter') {
    const before = input.value.slice(0, input.selectionStart);
    const indent = /[^\n]*$/.exec(before)![0].match(/^\s*/)![0];
    const opens = /\{\s*$/.test(before) ? '  ' : '';
    key.preventDefault();
    input.setRangeText('\n' + indent + opens, input.selectionStart, input.selectionEnd, 'end');
    input.dispatchEvent(new Event('input'));
  }
  input.dataset.escaped = key.key === 'Escape' ? 'yes' : '';
};

// A problem's place, in the source: the machine.lucy tab, and the caret
// there. There's one workbench on a page, found there (Lucy: home#18).
export const goToSource: Fn<void> = (context, event) => {
  const { line, column } = event.data as { line: number; column: number };
  const input = document.querySelector<HTMLTextAreaElement>('.workbench .editor__input[data-file="lucy"]');
  if (!input) return;
  const lines = input.value.split('\n');
  const offset = lines.slice(0, line - 1).reduce((sum, text) => sum + text.length + 1, 0) + column;
  input.focus();
  input.setSelectionRange(offset, offset);
};

// ----- Tabs ----------------------------------------------------------------------

// Each tab's aria-selected, class and panel's hidden is a key of its own,
// worked out here, as a comparison is computing, which Lucy leaves to the
// host.
export const sourceTabOf: Fn<string> = (context, event) => event.data?.target?.dataset.tab ?? context.sourceTab;
export const outputTabOf: Fn<string> = (context, event) => event.data?.target?.dataset.tab ?? context.outputTab;
const tab = (set: 'sourceTab' | 'outputTab', name: string) => ({
  selected: ((context) => String(context[set] === name)) as Fn<string>,
  className: ((context) => (context[set] === name ? 'workbench__tab workbench__tab--active' : 'workbench__tab')) as Fn<string>,
  hidden: ((context) => context[set] !== name) as Fn<boolean>,
});
const lucy = tab('sourceTab', 'lucy');
const host = tab('sourceTab', 'host');
const run = tab('outputTab', 'run');
const js = tab('outputTab', 'js');
const dts = tab('outputTab', 'dts');
const ts = tab('outputTab', 'ts');
export const { selected: selectedLucy, className: classLucy, hidden: hideLucy } = lucy;
export const { selected: selectedHost, className: classHost, hidden: hideHost } = host;
export const { selected: selectedRun, className: classRun, hidden: hideRun } = run;
export const { selected: selectedJs, className: classJs, hidden: hideJs } = js;
export const { selected: selectedDts, className: classDts, hidden: hideDts } = dts;
export const { selected: selectedTs, className: classTs, hidden: hideTs } = ts;

// ----- Compiling -------------------------------------------------------------------

const optionsOf = (event: Event) => (event.data?.target as HTMLElement).closest('.workbench__options')!;
export const targetOf: Fn<string> = (context, event) => optionsOf(event).querySelector<HTMLSelectElement>('[data-option="target"]')!.value;
export const hydrateOf: Fn<boolean> = (context, event) => optionsOf(event).querySelector<HTMLInputElement>('[data-option="hydrate"]')!.checked;

interface Result {
  js: string;
  dts: string;
  ts: string;
  dom: string;
  warnings: Diagnostic[];
  took: string;
}

// What's in the editor, compiled with the options picked, and for the
// browser, which is what the run pane runs.
export const compileAll: Fn<Promise<Result>> = async (context) => {
  const { compile } = await loadCompiler();
  const options = { print: false, target: (context.target ?? 'dom') as 'dom' | 'ssr', hydrate: Boolean(context.hydrate) };
  const started = performance.now();
  try {
    const { js, dts, warnings } = compile(context.lucy, 'machine.lucy', options);
    const { ts } = compile(context.lucy, 'machine.lucy', { ...options, format: 'ts' });
    const took = performance.now() - started;
    const dom = options.target === 'dom' && !options.hydrate ? js : compile(context.lucy, 'machine.lucy', { print: false }).js;
    return { js, dts, ts: ts ?? '', dom, warnings, took: took < 1 ? '<1' : took.toFixed(0) };
  } catch (error) {
    throw problemsOf(error);
  }
};

const result = (context: Context): Result => context.result;
export const compiledStatus: Fn<string> = (context) => `compiled in ${result(context).took} ms`;
export const shouldRun: Fn<boolean> = (context) => result(context).dom !== context.ran || context.host !== context.ranHost;

export const factoryOf: Fn<string> = (context) => {
  const factories = factoriesOf(context.ran);
  return factories.includes(context.factory) ? context.factory : (factories.at(-1) ?? '');
};
export const factoryListOf: Fn<string[]> = (context) => factoriesOf(context.ran);
export const eventsOf: Fn<string[]> = (context) => machineEvents(context.lucy, machineName(context.factory ?? ''));
export const pickedFactory: Fn<string> = (context, event) => event.data?.target?.value ?? context.factory;

// ----- Problems, and their marks in the editor ------------------------------------

// The problems in context.diagnostics, as problem machines show them. No
// problems is one line that says so; before the browser has compiled
// anything, in the build's words.
export const problemItems: Fn<object[]> = (context) => {
  const diagnostics: Diagnostic[] = context.diagnostics ?? [];
  if (diagnostics.length === 0) {
    const text = context.built ? 'No errors or warnings. (Compiled when the site was built.)' : 'No errors or warnings.';
    return [{ className: 'problem problem--ok', at: null, where: '', severity: '', severityClass: '', text }];
  }
  return diagnostics.map((problem) => ({
    className: `problem problem--${problem.severity}`,
    at: problem.line > 0 ? { line: problem.line, column: problem.column } : null,
    where: problem.line > 0 ? `${problem.line}:${problem.column + 1}` : 'file',
    severity: problem.severity,
    // A modifier is a whole class (Lucy: home#29).
    severityClass: `problem__severity problem__severity--${problem.severity}`,
    text: problem.message,
  }));
};
export const problemIsOk: Fn<boolean> = (context) => context.className === 'problem problem--ok';
export const problemLocated: Fn<boolean> = (context) => context.at !== null;

// A band in the editor for each problem with a line.
export const marksOf: Fn<{ className: string; style: string }[]> = (context) =>
  (context.diagnostics ?? [])
    .filter((problem: Diagnostic) => problem.line > 0)
    .map((problem: Diagnostic) => ({ className: `editor__mark editor__mark--${problem.severity}`, style: `--editor-line: ${problem.line - 1}` }));

// ----- Sharing ---------------------------------------------------------------------

export const shareUrl: Fn<string> = (context) =>
  new URL('playground/#' + encodeSource({ lucy: context.lucy, host: context.host }), document.baseURI).href;
// Copy the link, or, where the clipboard isn't allowed, go to it.
export const copyLink: Fn<Promise<void>> = async (context) => {
  const url = context.url as string;
  try {
    await navigator.clipboard.writeText(url);
  } catch (error) {
    location.href = url;
    throw error;
  }
};

// ----- A session: the machine, running --------------------------------------------

let frames = 0;
export const frameName: Fn<string> = () => `lucy-workbench-${++frames}`;
export const stageDoc: Fn<string> = (context) => stageDocument(context.frame);

export const noEventsText: Fn<string> = (context) => (context.events.length ? '' : 'no events');

export const isSingle: Fn<boolean> = (context) => context.factories.length < 2;
export const factoryOptions: Fn<{ value: string; label: string; selected: boolean }[]> = (context) =>
  context.factories.map((value: string) => ({ value, label: machineName(value) ?? 'the file’s machine', selected: value === context.factory }));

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

export const quotedState: Fn<string> = (context, event) => `'${report(event).state}'`;
export const contextOf: Fn<string> = (context, event) => report(event).context ?? '{}';
const moves = (graph?: Graph) => Boolean(graph && graph.states.length >= 2 && graph.edges.some((edge) => edge.from !== edge.to));
export const graphOf: Fn<string | null> = (context, event) => (moves(report(event).graph) ? JSON.stringify(report(event).graph) : null);
export const noGraphOf: Fn<boolean> = (context, event) => !moves(report(event).graph);
export const frameStyleOf: Fn<string> = (context, event) => `height: ${Math.min(report(event).height ?? 0, 480)}px`;

const entryClass = (kind: string) => `run__entry run__entry--${kind}`;
export const startEntryText: Fn<string> = (context, event) => `starts in '${report(event).state}'`;
export const reactedClass: Fn<string> = (context, event) => entryClass(report(event).handled ? 'event' : 'ignored');
export const reactedText: Fn<string> = (context, event) => {
  const { handled, changed, state, event: name } = report(event);
  return `${name} ${!handled ? 'isn’t handled in this state' : changed ? `→ '${state}'` : 'changed nothing (a guard?)'}`;
};
export const updateText: Fn<string> = (context, event) => `on its own → '${report(event).state}'`;
export const logClass: Fn<string> = (context, event) => entryClass(report(event).kind ?? 'note');

// An event button's click, or Enter in the data field (the first event):
// the event, with what's in the data field.
const withData = (context: Context, type: string) => {
  const data = parseData(context.dataText ?? '');
  return data === undefined ? { type } : { type, data };
};
export const outgoing: Fn<{ type: string; data?: unknown }> = (context, event) => withData(context, event.data);
export const isEnter: Fn<boolean> = (context, event) => event.data?.key === 'Enter';
export const firstOutgoing: Fn<{ type: string; data?: unknown }> = (context) => withData(context, context.events[0]);
