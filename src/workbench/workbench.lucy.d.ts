export type ExampleOptionState = 'shown';
export interface ExampleOptionInput {
  value: unknown;
  title: unknown;
}

export interface CreateExampleOptionOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<string, any> & ExampleOptionInput = Record<string, any> & ExampleOptionInput, TEvent extends { type: string } = { type: string }> {
  context: Partial<TContext> & ExampleOptionInput;
}

export interface ExampleOptionMachine<TContext extends Record<string, any> & ExampleOptionInput = Record<string, any> & ExampleOptionInput, TEvent extends { type: string } = { type: string }> {
  state: ExampleOptionState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: ExampleOptionMachine<TContext, TEvent>) => void): () => void;
  start(): ExampleOptionMachine<TContext, TEvent>;
  stop(): void;
}

export interface ExampleOptionServerMachine<TContext extends Record<string, any> & ExampleOptionInput = Record<string, any> & ExampleOptionInput, TEvent extends { type: string } = { type: string }> {
  state: ExampleOptionState;
  context: TContext;
  render(selected?: unknown): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: ExampleOptionServerMachine<TContext, TEvent>) => void): () => void;
  start(): ExampleOptionServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createExampleOption<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<string, any> & ExampleOptionInput = Record<string, any> & ExampleOptionInput, TEvent extends { type: string } = { type: string }>(options: CreateExampleOptionOptions<TSide, TContext, TEvent>): TSide extends 'ssr' ? ExampleOptionServerMachine<TContext, TEvent> : ExampleOptionMachine<TContext, TEvent>;

export type ProblemState = 'choosing' | 'ok' | 'located' | 'unlocated';
export type ProblemEventName = 'go';
export interface ProblemInput {
  ok: unknown;
  at: unknown;
  where: unknown;
  severity: unknown;
  text: unknown;
}

export interface CreateProblemOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<string, any> & ProblemInput = Record<string, any> & ProblemInput, TEvent extends { type: ProblemEventName } = { type: ProblemEventName }> {
  context: Partial<TContext> & ProblemInput;
  parent?: { send(event: { type: 'goTo'; data?: unknown }): void };
}

export interface ProblemMachine<TContext extends Record<string, any> & ProblemInput = Record<string, any> & ProblemInput, TEvent extends { type: ProblemEventName } = { type: ProblemEventName }> {
  state: ProblemState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: ProblemMachine<TContext, TEvent>) => void): () => void;
  start(): ProblemMachine<TContext, TEvent>;
  stop(): void;
}

export interface ProblemServerMachine<TContext extends Record<string, any> & ProblemInput = Record<string, any> & ProblemInput, TEvent extends { type: ProblemEventName } = { type: ProblemEventName }> {
  state: ProblemState;
  context: TContext;
  render(): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: ProblemServerMachine<TContext, TEvent>) => void): () => void;
  start(): ProblemServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createProblem<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<string, any> & ProblemInput = Record<string, any> & ProblemInput, TEvent extends { type: ProblemEventName } = { type: ProblemEventName }>(options: CreateProblemOptions<TSide, TContext, TEvent>): TSide extends 'ssr' ? ProblemServerMachine<TContext, TEvent> : ProblemMachine<TContext, TEvent>;

export type MarkState = 'shown';
export interface MarkInput {
  severity: unknown;
  line: unknown;
}

export interface CreateMarkOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<string, any> & MarkInput = Record<string, any> & MarkInput, TEvent extends { type: string } = { type: string }> {
  context: Partial<TContext> & MarkInput;
}

export interface MarkMachine<TContext extends Record<string, any> & MarkInput = Record<string, any> & MarkInput, TEvent extends { type: string } = { type: string }> {
  state: MarkState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: MarkMachine<TContext, TEvent>) => void): () => void;
  start(): MarkMachine<TContext, TEvent>;
  stop(): void;
}

export interface MarkServerMachine<TContext extends Record<string, any> & MarkInput = Record<string, any> & MarkInput, TEvent extends { type: string } = { type: string }> {
  state: MarkState;
  context: TContext;
  render(): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: MarkServerMachine<TContext, TEvent>) => void): () => void;
  start(): MarkServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createMark<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<string, any> & MarkInput = Record<string, any> & MarkInput, TEvent extends { type: string } = { type: string }>(options: CreateMarkOptions<TSide, TContext, TEvent>): TSide extends 'ssr' ? MarkServerMachine<TContext, TEvent> : MarkMachine<TContext, TEvent>;

export type EntryState = 'shown';
export interface EntryInput {
  kind: unknown;
  text: unknown;
}

export interface CreateEntryOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<string, any> & EntryInput = Record<string, any> & EntryInput, TEvent extends { type: string } = { type: string }> {
  context: Partial<TContext> & EntryInput;
}

export interface EntryMachine<TContext extends Record<string, any> & EntryInput = Record<string, any> & EntryInput, TEvent extends { type: string } = { type: string }> {
  state: EntryState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: EntryMachine<TContext, TEvent>) => void): () => void;
  start(): EntryMachine<TContext, TEvent>;
  stop(): void;
}

export interface EntryServerMachine<TContext extends Record<string, any> & EntryInput = Record<string, any> & EntryInput, TEvent extends { type: string } = { type: string }> {
  state: EntryState;
  context: TContext;
  render(): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: EntryServerMachine<TContext, TEvent>) => void): () => void;
  start(): EntryServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createEntry<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<string, any> & EntryInput = Record<string, any> & EntryInput, TEvent extends { type: string } = { type: string }>(options: CreateEntryOptions<TSide, TContext, TEvent>): TSide extends 'ssr' ? EntryServerMachine<TContext, TEvent> : EntryMachine<TContext, TEvent>;

export type EventButtonState = 'ready';
export type EventButtonEventName = 'click';
export interface EventButtonInput {
  name: unknown;
}

export interface CreateEventButtonOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<string, any> & EventButtonInput = Record<string, any> & EventButtonInput, TEvent extends { type: EventButtonEventName } = { type: EventButtonEventName }> {
  context: Partial<TContext> & EventButtonInput;
  parent?: { send(event: { type: 'fire'; data?: unknown }): void };
}

export interface EventButtonMachine<TContext extends Record<string, any> & EventButtonInput = Record<string, any> & EventButtonInput, TEvent extends { type: EventButtonEventName } = { type: EventButtonEventName }> {
  state: EventButtonState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: EventButtonMachine<TContext, TEvent>) => void): () => void;
  start(): EventButtonMachine<TContext, TEvent>;
  stop(): void;
}

export interface EventButtonServerMachine<TContext extends Record<string, any> & EventButtonInput = Record<string, any> & EventButtonInput, TEvent extends { type: EventButtonEventName } = { type: EventButtonEventName }> {
  state: EventButtonState;
  context: TContext;
  render(): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: EventButtonServerMachine<TContext, TEvent>) => void): () => void;
  start(): EventButtonServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createEventButton<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<string, any> & EventButtonInput = Record<string, any> & EventButtonInput, TEvent extends { type: EventButtonEventName } = { type: EventButtonEventName }>(options: CreateEventButtonOptions<TSide, TContext, TEvent>): TSide extends 'ssr' ? EventButtonServerMachine<TContext, TEvent> : EventButtonMachine<TContext, TEvent>;

export type FactoryOptionState = 'shown';
export interface FactoryOptionInput {
  value: unknown;
  label: unknown;
}

export interface CreateFactoryOptionOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<string, any> & FactoryOptionInput = Record<string, any> & FactoryOptionInput, TEvent extends { type: string } = { type: string }> {
  context: Partial<TContext> & FactoryOptionInput;
}

export interface FactoryOptionMachine<TContext extends Record<string, any> & FactoryOptionInput = Record<string, any> & FactoryOptionInput, TEvent extends { type: string } = { type: string }> {
  state: FactoryOptionState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: FactoryOptionMachine<TContext, TEvent>) => void): () => void;
  start(): FactoryOptionMachine<TContext, TEvent>;
  stop(): void;
}

export interface FactoryOptionServerMachine<TContext extends Record<string, any> & FactoryOptionInput = Record<string, any> & FactoryOptionInput, TEvent extends { type: string } = { type: string }> {
  state: FactoryOptionState;
  context: TContext;
  render(selected?: unknown): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: FactoryOptionServerMachine<TContext, TEvent>) => void): () => void;
  start(): FactoryOptionServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createFactoryOption<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<string, any> & FactoryOptionInput = Record<string, any> & FactoryOptionInput, TEvent extends { type: string } = { type: string }>(options: CreateFactoryOptionOptions<TSide, TContext, TEvent>): TSide extends 'ssr' ? FactoryOptionServerMachine<TContext, TEvent> : FactoryOptionMachine<TContext, TEvent>;

export type SessionState = 'introducing' | 'linking' | 'running';
export type SessionEventName = 'frameReady' | 'started' | 'graph' | 'reacted' | 'update' | 'log' | 'crashed' | 'resized' | 'typed' | 'dataKey' | 'fire' | 'restart' | 'pick';
export type SessionContextKey = 'doc' | 'stateText' | 'contextText' | 'finished' | 'hasView' | 'noGraph' | 'noEventsNote' | 'single' | 'buttons' | 'options' | 'link' | 'state' | 'log' | 'diagram' | 'frameStyle' | 'dataText';
export interface SessionInput {
  js: unknown;
  host: unknown;
  factory: unknown;
  factories: unknown;
  events: unknown;
  frame: unknown;
}
export interface SessionRefs {
  frame: HTMLIFrameElement | null;
}

export interface CreateSessionOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<SessionContextKey, any> & SessionInput = Record<SessionContextKey, any> & SessionInput, TEvent extends { type: SessionEventName } = { type: SessionEventName }> {
  context: Partial<TContext> & SessionInput;
  parent?: { send(event: { type: 'restart' | 'pick'; data?: unknown }): void };
}

export interface SessionMachine<TContext extends Record<SessionContextKey, any> & SessionInput = Record<SessionContextKey, any> & SessionInput, TEvent extends { type: SessionEventName } = { type: SessionEventName }> {
  state: SessionState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: SessionMachine<TContext, TEvent>) => void): () => void;
  start(): SessionMachine<TContext, TEvent>;
  stop(): void;
}

export interface SessionServerMachine<TContext extends Record<SessionContextKey, any> & SessionInput = Record<SessionContextKey, any> & SessionInput, TEvent extends { type: SessionEventName } = { type: SessionEventName }> {
  state: SessionState;
  context: TContext;
  render(): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: SessionServerMachine<TContext, TEvent>) => void): () => void;
  start(): SessionServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createSession<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<SessionContextKey, any> & SessionInput = Record<SessionContextKey, any> & SessionInput, TEvent extends { type: SessionEventName } = { type: SessionEventName }>(options: CreateSessionOptions<TSide, TContext, TEvent>): TSide extends 'ssr' ? SessionServerMachine<TContext, TEvent> : SessionMachine<TContext, TEvent>;

export type ShareState = 'idle' | 'copying' | 'copied';
export type ShareEventName = 'click' | 'copy';
export type ShareContextKey = 'label' | 'url';

export interface CreateShareOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<ShareContextKey, any> = Record<ShareContextKey, any>, TEvent extends { type: ShareEventName } = { type: ShareEventName }> {
  context?: Partial<TContext>;
  parent?: { send(event: { type: 'share'; data?: unknown }): void };
}

export interface ShareMachine<TContext extends Record<ShareContextKey, any> = Record<ShareContextKey, any>, TEvent extends { type: ShareEventName } = { type: ShareEventName }> {
  state: ShareState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: ShareMachine<TContext, TEvent>) => void): () => void;
  start(): ShareMachine<TContext, TEvent>;
  stop(): void;
}

export interface ShareServerMachine<TContext extends Record<ShareContextKey, any> = Record<ShareContextKey, any>, TEvent extends { type: ShareEventName } = { type: ShareEventName }> {
  state: ShareState;
  context: TContext;
  render(): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: ShareServerMachine<TContext, TEvent>) => void): () => void;
  start(): ShareServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createShare<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<ShareContextKey, any> = Record<ShareContextKey, any>, TEvent extends { type: ShareEventName } = { type: ShareEventName }>(options?: CreateShareOptions<TSide, TContext, TEvent>): TSide extends 'ssr' ? ShareServerMachine<TContext, TEvent> : ShareMachine<TContext, TEvent>;

export type SourceTabsState = 'lucy' | 'host';
export type SourceTabsEventName = 'host' | 'lucy';
export type SourceTabsContextKey = 'lucyTab' | 'hostTab' | 'lucySelected' | 'hostSelected';

export interface CreateSourceTabsOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<SourceTabsContextKey, any> = Record<SourceTabsContextKey, any>, TEvent extends { type: SourceTabsEventName } = { type: SourceTabsEventName }> {
  context?: Partial<TContext>;
  parent?: { send(event: { type: 'showLucy' | 'showHost'; data?: unknown }): void };
}

export interface SourceTabsMachine<TContext extends Record<SourceTabsContextKey, any> = Record<SourceTabsContextKey, any>, TEvent extends { type: SourceTabsEventName } = { type: SourceTabsEventName }> {
  state: SourceTabsState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: SourceTabsMachine<TContext, TEvent>) => void): () => void;
  start(): SourceTabsMachine<TContext, TEvent>;
  stop(): void;
}

export interface SourceTabsServerMachine<TContext extends Record<SourceTabsContextKey, any> = Record<SourceTabsContextKey, any>, TEvent extends { type: SourceTabsEventName } = { type: SourceTabsEventName }> {
  state: SourceTabsState;
  context: TContext;
  render(): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: SourceTabsServerMachine<TContext, TEvent>) => void): () => void;
  start(): SourceTabsServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createSourceTabs<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<SourceTabsContextKey, any> = Record<SourceTabsContextKey, any>, TEvent extends { type: SourceTabsEventName } = { type: SourceTabsEventName }>(options?: CreateSourceTabsOptions<TSide, TContext, TEvent>): TSide extends 'ssr' ? SourceTabsServerMachine<TContext, TEvent> : SourceTabsMachine<TContext, TEvent>;

export type OutputTabsState = 'js' | 'run' | 'dts' | 'ts';
export type OutputTabsEventName = 'live' | 'run' | 'dts' | 'ts' | 'js';
export type OutputTabsContextKey = 'runTab' | 'jsTab' | 'dtsTab' | 'tsTab' | 'runSelected' | 'jsSelected' | 'dtsSelected' | 'tsSelected' | 'runHidden';
export interface OutputTabsInput {
  runHidden?: boolean;
}

export interface CreateOutputTabsOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<OutputTabsContextKey, any> & OutputTabsInput = Record<OutputTabsContextKey, any> & OutputTabsInput, TEvent extends { type: OutputTabsEventName } = { type: OutputTabsEventName }> {
  context?: Partial<TContext> & OutputTabsInput;
  parent?: { send(event: { type: 'showJs' | 'showRun' | 'showDts' | 'showTs'; data?: unknown }): void };
}

export interface OutputTabsMachine<TContext extends Record<OutputTabsContextKey, any> & OutputTabsInput = Record<OutputTabsContextKey, any> & OutputTabsInput, TEvent extends { type: OutputTabsEventName } = { type: OutputTabsEventName }> {
  state: OutputTabsState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: OutputTabsMachine<TContext, TEvent>) => void): () => void;
  start(): OutputTabsMachine<TContext, TEvent>;
  stop(): void;
}

export interface OutputTabsServerMachine<TContext extends Record<OutputTabsContextKey, any> & OutputTabsInput = Record<OutputTabsContextKey, any> & OutputTabsInput, TEvent extends { type: OutputTabsEventName } = { type: OutputTabsEventName }> {
  state: OutputTabsState;
  context: TContext;
  render(): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: OutputTabsServerMachine<TContext, TEvent>) => void): () => void;
  start(): OutputTabsServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createOutputTabs<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<OutputTabsContextKey, any> & OutputTabsInput = Record<OutputTabsContextKey, any> & OutputTabsInput, TEvent extends { type: OutputTabsEventName } = { type: OutputTabsEventName }>(options?: CreateOutputTabsOptions<TSide, TContext, TEvent>): TSide extends 'ssr' ? OutputTabsServerMachine<TContext, TEvent> : OutputTabsMachine<TContext, TEvent>;

export type WorkbenchState = 'rendered' | 'live.compiling' | 'live.waiting' | 'live.compiled' | 'live.failed' | 'live.ready';
export type WorkbenchEventName = 'chooseExample' | 'hashChanged' | 'editLucy' | 'editHost' | 'key' | 'scrollLucy' | 'scrollHost' | 'option' | 'showLucy' | 'showHost' | 'showRun' | 'showJs' | 'showDts' | 'showTs' | 'goTo' | 'restart' | 'pick' | 'share';
export type WorkbenchContextKey = 'examples' | 'built' | 'problems' | 'sourceTabs' | 'outputTabs' | 'locked' | 'optionsHidden' | 'notCustom' | 'lucy' | 'host' | 'example' | 'hint' | 'lucyLines' | 'hostLines' | 'lucyHtml' | 'hostHtml' | 'watcher' | 'sharer' | 'factory' | 'lucyShift' | 'lucyGutterShift' | 'marksShift' | 'hostShift' | 'hostGutterShift' | 'target' | 'hydrate' | 'hideLucy' | 'hideHost' | 'hideRun' | 'hideJs' | 'hideDts' | 'hideTs' | 'sessions' | 'result' | 'diagnostics' | 'status' | 'js' | 'dts' | 'ts' | 'jsHtml' | 'dtsHtml' | 'tsHtml' | 'stale' | 'marks' | 'ran' | 'ranHost';
export interface WorkbenchInput {
  full: unknown;
  notCustom?: boolean;
  status?: string;
  locked?: boolean;
  optionsHidden?: boolean;
  hideLucy?: boolean;
  hideHost?: boolean;
  hideRun?: boolean;
  hideJs?: boolean;
  hideDts?: boolean;
  hideTs?: boolean;
}
export interface WorkbenchRefs {
  workbench: HTMLDivElement | null;
  lucyInput: HTMLTextAreaElement | null;
  target: HTMLSelectElement | null;
  hydrate: HTMLInputElement | null;
}

export type CreateWorkbenchOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<WorkbenchContextKey, any> & WorkbenchInput = Record<WorkbenchContextKey, any> & WorkbenchInput, TEvent extends { type: WorkbenchEventName } = { type: WorkbenchEventName }> = {
  context: Partial<TContext> & WorkbenchInput;
} & (TSide extends 'ssr' ? unknown : { hydrate: ParentNode });

export interface WorkbenchMachine<TContext extends Record<WorkbenchContextKey, any> & WorkbenchInput = Record<WorkbenchContextKey, any> & WorkbenchInput, TEvent extends { type: WorkbenchEventName } = { type: WorkbenchEventName }> {
  state: WorkbenchState;
  context: TContext;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: WorkbenchMachine<TContext, TEvent>) => void): () => void;
  start(): WorkbenchMachine<TContext, TEvent>;
  stop(): void;
}

export interface WorkbenchServerMachine<TContext extends Record<WorkbenchContextKey, any> & WorkbenchInput = Record<WorkbenchContextKey, any> & WorkbenchInput, TEvent extends { type: WorkbenchEventName } = { type: WorkbenchEventName }> {
  state: WorkbenchState;
  context: TContext;
  render(): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: WorkbenchServerMachine<TContext, TEvent>) => void): () => void;
  start(): WorkbenchServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createWorkbench<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<WorkbenchContextKey, any> & WorkbenchInput = Record<WorkbenchContextKey, any> & WorkbenchInput, TEvent extends { type: WorkbenchEventName } = { type: WorkbenchEventName }>(options: CreateWorkbenchOptions<TSide, TContext, TEvent>): TSide extends 'ssr' ? WorkbenchServerMachine<TContext, TEvent> : WorkbenchMachine<TContext, TEvent>;

// Each machine with a view as a component: its props are its context.
export type ExampleOptionProps = Record<string, unknown> & ExampleOptionInput;
export declare const ExampleOption: (props: ExampleOptionProps) => unknown;
export type ProblemProps = Record<string, unknown> & ProblemInput;
export declare const Problem: (props: ProblemProps) => unknown;
export type MarkProps = Record<string, unknown> & MarkInput;
export declare const Mark: (props: MarkProps) => unknown;
export type EntryProps = Record<string, unknown> & EntryInput;
export declare const Entry: (props: EntryProps) => unknown;
export type EventButtonProps = Record<string, unknown> & EventButtonInput;
export declare const EventButton: (props: EventButtonProps) => unknown;
export type FactoryOptionProps = Record<string, unknown> & FactoryOptionInput;
export declare const FactoryOption: (props: FactoryOptionProps) => unknown;
export type SessionProps = Partial<Record<SessionContextKey, unknown>> & SessionInput;
export declare const Session: (props: SessionProps) => unknown;
export type ShareProps = Partial<Record<ShareContextKey, unknown>>;
export declare const Share: (props: ShareProps) => unknown;
export type SourceTabsProps = Partial<Record<SourceTabsContextKey, unknown>>;
export declare const SourceTabs: (props: SourceTabsProps) => unknown;
export type OutputTabsProps = Partial<Record<OutputTabsContextKey, unknown>> & OutputTabsInput;
export declare const OutputTabs: (props: OutputTabsProps) => unknown;
export type WorkbenchProps = Partial<Record<WorkbenchContextKey, unknown>> & WorkbenchInput;
export declare const Workbench: (props: WorkbenchProps) => unknown;
