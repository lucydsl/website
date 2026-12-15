// The notebook's kernel: what every cell and the console on a page share.
// One compiler (Lucy's own, built to WebAssembly in @lucy/liblucy), loaded
// once, the first time anything needs it; one execution count, so [n]
// counts every run on the page, wherever it happened; and the sandboxed
// page a machine runs in (src/workbench/runner.js).
import Prism from '../workbench/prism-browser.ts';
import runnerSource from '../workbench/runner.js?raw';

type Liblucy = typeof import('@lucy/liblucy');

export interface Diagnostic {
  severity: 'error' | 'warning';
  message: string;
  line: number;
  column: number;
}

let compiler: Promise<Liblucy> | undefined;
export function loadCompiler(): Promise<Liblucy> {
  compiler ??= import('@lucy/liblucy').then(async (lib) => {
    await lib.ready;
    return lib;
  });
  return compiler;
}

export const compilerLoaded = () => compiler !== undefined;

export interface Compiled {
  js: string;
  dts: string;
  ts?: string;
  warnings: Diagnostic[];
  took: string;
}

// Compile, or the compiler's problems as what it threw.
export async function compileLucy(source: string, format: 'js' | 'ts' = 'js'): Promise<Compiled> {
  const { compile } = await loadCompiler();
  const started = performance.now();
  try {
    const { js, dts, warnings } = compile(source, 'machine.lucy', { print: false });
    const ts = format === 'ts' ? compile(source, 'machine.lucy', { print: false, format: 'ts' }).ts : undefined;
    const took = performance.now() - started;
    return { js, dts, ts, warnings, took: took < 1 ? '<1' : took.toFixed(0) };
  } catch (error) {
    throw problemsOf(error);
  }
}

export function problemsOf(error: unknown): Diagnostic[] {
  return (error as { diagnostics?: Diagnostic[] }).diagnostics ?? [
    { severity: 'error', message: String((error as Error).message ?? error), line: 0, column: 0 },
  ];
}

// The execution count: one more for every run on the page.
let runs = 0;
export const nextCount = () => ++runs;
// Count runs the page was rendered with (the console's session so far).
export const advanceCount = (to: number) => {
  runs = Math.max(runs, to);
};

const grammar = (lang: string) =>
  lang === 'lucy' ? Prism.languages.lucy : lang === 'ts' ? Prism.languages.typescript : Prism.languages.javascript;
export const highlight = (code: string, lang: 'lucy' | 'js' | 'ts') => Prism.highlight(code, grammar(lang), lang);

// "createTodoList" -> "todoList"; the default export is the file's own machine.
export const machineName = (factory: string) =>
  factory === 'default' ? undefined : factory.replace(/^create/, '').replace(/^./, (c) => c.toLowerCase());

export function factoriesOf(js: string): string[] {
  const names = [...js.matchAll(/^export function (create\w+)/gm)].map((match) => match[1]);
  return /^export default function/m.test(js) ? ['default', ...names] : names;
}

// An event's data, as typed: JSON if it is JSON, or else the text.
export function parseData(text: string): unknown {
  if (!text.trim()) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

// The page a machine runs in: the runner, and the site's styles for its view.
export function stageDocument() {
  const base = document.baseURI;
  return `<!doctype html><html><head><meta charset="utf-8"><base href="${base}">
<link rel="stylesheet" href="styles/tokens.css"><link rel="stylesheet" href="styles/fonts.css">
<link rel="stylesheet" href="styles/base.css"><link rel="stylesheet" href="styles/stage.css"></head>
<body class="stage-page"><div class="stage"></div><script type="module">${runnerSource.replace(/<\/script/gi, '<\\/script')}</script></body></html>`;
}

export function runnerFrame(title: string, className: string): HTMLIFrameElement {
  const frame = document.createElement('iframe');
  frame.className = className;
  frame.title = title;
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.srcdoc = stageDocument();
  return frame;
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
