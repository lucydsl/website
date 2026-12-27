export type ExampleOptionState = 'shown';
export interface ExampleOptionInput {
  value: unknown;
  title: unknown;
  selected: unknown;
}

export interface CreateExampleOptionOptions<TContext extends Record<string, any> & ExampleOptionInput, TEvent extends { type: string }> {
  context: TContext;
}

export interface ExampleOptionMachine<TContext extends Record<string, any> & ExampleOptionInput, TEvent extends { type: string }> {
  state: ExampleOptionState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: ExampleOptionMachine<TContext, TEvent>) => void): () => void;
  start(): ExampleOptionMachine<TContext, TEvent>;
  stop(): void;
}

export function createExampleOption<TContext extends Record<string, any> & ExampleOptionInput = Record<string, any> & ExampleOptionInput, TEvent extends { type: string } = { type: string }>(options: CreateExampleOptionOptions<TContext, TEvent>): ExampleOptionMachine<TContext, TEvent>;

export type ProblemState = 'choosing' | 'ok' | 'located' | 'unlocated';
export type ProblemEventName = 'go';
export interface ProblemInput {
  className: unknown;
  at: unknown;
  where: unknown;
  severity: unknown;
  severityClass: unknown;
  text: unknown;
}

export interface CreateProblemOptions<TContext extends Record<string, any> & ProblemInput, TEvent extends { type: ProblemEventName }> {
  context: TContext;
  parent?: { send(event: { type: 'goTo'; data?: unknown }): void };
}

export interface ProblemMachine<TContext extends Record<string, any> & ProblemInput, TEvent extends { type: ProblemEventName }> {
  state: ProblemState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: ProblemMachine<TContext, TEvent>) => void): () => void;
  start(): ProblemMachine<TContext, TEvent>;
  stop(): void;
}

export function createProblem<TContext extends Record<string, any> & ProblemInput = Record<string, any> & ProblemInput, TEvent extends { type: ProblemEventName } = { type: ProblemEventName }>(options: CreateProblemOptions<TContext, TEvent>): ProblemMachine<TContext, TEvent>;

export type MarkState = 'shown';
export interface MarkInput {
  className: unknown;
  style: unknown;
}

export interface CreateMarkOptions<TContext extends Record<string, any> & MarkInput, TEvent extends { type: string }> {
  context: TContext;
}

export interface MarkMachine<TContext extends Record<string, any> & MarkInput, TEvent extends { type: string }> {
  state: MarkState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: MarkMachine<TContext, TEvent>) => void): () => void;
  start(): MarkMachine<TContext, TEvent>;
  stop(): void;
}

export function createMark<TContext extends Record<string, any> & MarkInput = Record<string, any> & MarkInput, TEvent extends { type: string } = { type: string }>(options: CreateMarkOptions<TContext, TEvent>): MarkMachine<TContext, TEvent>;

export type EntryState = 'shown';
export interface EntryInput {
  className: unknown;
  text: unknown;
}

export interface CreateEntryOptions<TContext extends Record<string, any> & EntryInput, TEvent extends { type: string }> {
  context: TContext;
}

export interface EntryMachine<TContext extends Record<string, any> & EntryInput, TEvent extends { type: string }> {
  state: EntryState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: EntryMachine<TContext, TEvent>) => void): () => void;
  start(): EntryMachine<TContext, TEvent>;
  stop(): void;
}

export function createEntry<TContext extends Record<string, any> & EntryInput = Record<string, any> & EntryInput, TEvent extends { type: string } = { type: string }>(options: CreateEntryOptions<TContext, TEvent>): EntryMachine<TContext, TEvent>;

export type EventButtonState = 'ready';
export type EventButtonEventName = 'click';
export interface EventButtonInput {
  name: unknown;
}

export interface CreateEventButtonOptions<TContext extends Record<string, any> & EventButtonInput, TEvent extends { type: EventButtonEventName }> {
  context: TContext;
  parent?: { send(event: { type: 'fire'; data?: unknown }): void };
}

export interface EventButtonMachine<TContext extends Record<string, any> & EventButtonInput, TEvent extends { type: EventButtonEventName }> {
  state: EventButtonState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: EventButtonMachine<TContext, TEvent>) => void): () => void;
  start(): EventButtonMachine<TContext, TEvent>;
  stop(): void;
}

export function createEventButton<TContext extends Record<string, any> & EventButtonInput = Record<string, any> & EventButtonInput, TEvent extends { type: EventButtonEventName } = { type: EventButtonEventName }>(options: CreateEventButtonOptions<TContext, TEvent>): EventButtonMachine<TContext, TEvent>;

export type FactoryOptionState = 'shown';
export interface FactoryOptionInput {
  value: unknown;
  label: unknown;
  selected: unknown;
}

export interface CreateFactoryOptionOptions<TContext extends Record<string, any> & FactoryOptionInput, TEvent extends { type: string }> {
  context: TContext;
}

export interface FactoryOptionMachine<TContext extends Record<string, any> & FactoryOptionInput, TEvent extends { type: string }> {
  state: FactoryOptionState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: FactoryOptionMachine<TContext, TEvent>) => void): () => void;
  start(): FactoryOptionMachine<TContext, TEvent>;
  stop(): void;
}

export function createFactoryOption<TContext extends Record<string, any> & FactoryOptionInput = Record<string, any> & FactoryOptionInput, TEvent extends { type: string } = { type: string }>(options: CreateFactoryOptionOptions<TContext, TEvent>): FactoryOptionMachine<TContext, TEvent>;

export type SessionState = 'introducing' | 'linking' | 'running';
export type SessionEventName = 'started' | 'graph' | 'reacted' | 'update' | 'log' | 'crashed' | 'resized' | 'typed' | 'dataKey' | 'fire' | 'restart' | 'pick';
export type SessionContextKey = 'doc' | 'stateText' | 'contextText' | 'finished' | 'hasView' | 'noGraph' | 'noEventsNote' | 'single' | 'buttons' | 'options' | 'link' | 'state' | 'log' | 'graph' | 'frameStyle' | 'dataText';
export interface SessionInput {
  js: unknown;
  host: unknown;
  factory: unknown;
  factories: unknown;
  events: unknown;
  frame: unknown;
}

export interface CreateSessionOptions<TContext extends Record<SessionContextKey, any> & SessionInput, TEvent extends { type: SessionEventName }> {
  context: TContext;
  parent?: { send(event: { type: 'restart' | 'pick'; data?: unknown }): void };
}

export interface SessionMachine<TContext extends Record<SessionContextKey, any> & SessionInput, TEvent extends { type: SessionEventName }> {
  state: SessionState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: SessionMachine<TContext, TEvent>) => void): () => void;
  start(): SessionMachine<TContext, TEvent>;
  stop(): void;
}

export function createSession<TContext extends Record<SessionContextKey, any> & SessionInput = Record<SessionContextKey, any> & SessionInput, TEvent extends { type: SessionEventName } = { type: SessionEventName }>(options: CreateSessionOptions<TContext, TEvent>): SessionMachine<TContext, TEvent>;

export type ShareState = 'introducing' | 'idle' | 'copying' | 'copied';
export type ShareEventName = 'click' | 'copy';
export type ShareContextKey = 'label' | 'url';

export interface CreateShareOptions<TContext extends Record<ShareContextKey, any>, TEvent extends { type: ShareEventName }> {
  context?: TContext;
  parent?: { send(event: { type: 'sharerReady' | 'share'; data?: unknown }): void };
}

export interface ShareMachine<TContext extends Record<ShareContextKey, any>, TEvent extends { type: ShareEventName }> {
  state: ShareState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: ShareMachine<TContext, TEvent>) => void): () => void;
  start(): ShareMachine<TContext, TEvent>;
  stop(): void;
}

export function createShare<TContext extends Record<ShareContextKey, any> = Record<ShareContextKey, any>, TEvent extends { type: ShareEventName } = { type: ShareEventName }>(options?: CreateShareOptions<TContext, TEvent>): ShareMachine<TContext, TEvent>;

export type WorkbenchState = 'rendered' | 'live.compiling' | 'live.waiting' | 'live.compiled' | 'live.failed' | 'live.ready';
export type WorkbenchEventName = 'sharerReady' | 'chooseExample' | 'hashChanged' | 'editLucy' | 'editHost' | 'key' | 'scrollLucy' | 'scrollHost' | 'option' | 'sourceTab' | 'outputTab' | 'goTo' | 'restart' | 'pick' | 'share';
export type WorkbenchContextKey = 'examples' | 'built' | 'problems' | 'locked' | 'runHidden' | 'shareHidden' | 'optionsHidden' | 'notCustom' | 'lucy' | 'host' | 'example' | 'hint' | 'lucyLines' | 'hostLines' | 'outputTab' | 'selectedRun' | 'selectedJs' | 'selectedDts' | 'selectedTs' | 'classRun' | 'classJs' | 'classDts' | 'classTs' | 'hideRun' | 'hideJs' | 'hideDts' | 'hideTs' | 'watcher' | 'sharers' | 'sharer' | 'factory' | 'lucyShift' | 'lucyGutterShift' | 'marksShift' | 'hostShift' | 'hostGutterShift' | 'target' | 'hydrate' | 'sourceTab' | 'selectedLucy' | 'selectedHost' | 'classLucy' | 'classHost' | 'hideLucy' | 'hideHost' | 'sessions' | 'result' | 'diagnostics' | 'status' | 'js' | 'dts' | 'ts' | 'outputClass' | 'marks' | 'ran' | 'ranHost';
export interface WorkbenchInput {
  full: unknown;
  notCustom?: boolean;
  status?: string;
  locked?: boolean;
  shareHidden?: boolean;
  runHidden?: boolean;
  optionsHidden?: boolean;
  outputClass?: string;
  sourceTab?: string;
  outputTab?: string;
}

export interface CreateWorkbenchOptions<TContext extends Record<WorkbenchContextKey, any> & WorkbenchInput, TEvent extends { type: WorkbenchEventName }> {
  context: TContext;
  hydrate: ParentNode;
}

export interface WorkbenchMachine<TContext extends Record<WorkbenchContextKey, any> & WorkbenchInput, TEvent extends { type: WorkbenchEventName }> {
  state: WorkbenchState;
  context: TContext;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: WorkbenchMachine<TContext, TEvent>) => void): () => void;
  start(): WorkbenchMachine<TContext, TEvent>;
  stop(): void;
}

export function createWorkbench<TContext extends Record<WorkbenchContextKey, any> & WorkbenchInput = Record<WorkbenchContextKey, any> & WorkbenchInput, TEvent extends { type: WorkbenchEventName } = { type: WorkbenchEventName }>(options: CreateWorkbenchOptions<TContext, TEvent>): WorkbenchMachine<TContext, TEvent>;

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
export type WorkbenchProps = Partial<Record<WorkbenchContextKey, unknown>> & WorkbenchInput;
export declare const Workbench: (props: WorkbenchProps) => unknown;
