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

export type ReportState = 'introducing' | 'filling' | 'shown';
export type ReportEventName = 'goTo';
export type ReportContextKey = 'problems' | 'index';
export interface ReportInput {
  diagnostics: unknown;
  built: unknown;
}

export interface CreateReportOptions<TContext extends Record<ReportContextKey, any> & ReportInput, TEvent extends { type: ReportEventName }> {
  context: TContext;
  parent?: { send(event: { type: 'reported' | 'goTo'; data?: unknown }): void };
}

export interface ReportMachine<TContext extends Record<ReportContextKey, any> & ReportInput, TEvent extends { type: ReportEventName }> {
  state: ReportState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: ReportMachine<TContext, TEvent>) => void): () => void;
  start(): ReportMachine<TContext, TEvent>;
  stop(): void;
}

export function createReport<TContext extends Record<ReportContextKey, any> & ReportInput = Record<ReportContextKey, any> & ReportInput, TEvent extends { type: ReportEventName } = { type: ReportEventName }>(options: CreateReportOptions<TContext, TEvent>): ReportMachine<TContext, TEvent>;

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

export type MarkSetState = 'introducing' | 'filling' | 'shown';
export type MarkSetContextKey = 'marks' | 'index';
export interface MarkSetInput {
  diagnostics: unknown;
}

export interface CreateMarkSetOptions<TContext extends Record<MarkSetContextKey, any> & MarkSetInput, TEvent extends { type: string }> {
  context: TContext;
  parent?: { send(event: { type: 'marked'; data?: unknown }): void };
}

export interface MarkSetMachine<TContext extends Record<MarkSetContextKey, any> & MarkSetInput, TEvent extends { type: string }> {
  state: MarkSetState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: MarkSetMachine<TContext, TEvent>) => void): () => void;
  start(): MarkSetMachine<TContext, TEvent>;
  stop(): void;
}

export function createMarkSet<TContext extends Record<MarkSetContextKey, any> & MarkSetInput = Record<MarkSetContextKey, any> & MarkSetInput, TEvent extends { type: string } = { type: string }>(options: CreateMarkSetOptions<TContext, TEvent>): MarkSetMachine<TContext, TEvent>;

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

export type SessionState = 'introducing' | 'buttons' | 'options' | 'linking' | 'running';
export type SessionEventName = 'started' | 'graph' | 'reacted' | 'update' | 'log' | 'crashed' | 'resized' | 'typed' | 'dataKey' | 'fire' | 'restart' | 'pick';
export type SessionContextKey = 'doc' | 'stateText' | 'contextText' | 'notDone' | 'noView' | 'noGraph' | 'noEvents' | 'noEventsNote' | 'single' | 'buttons' | 'eventIndex' | 'options' | 'optionIndex' | 'link' | 'state' | 'log' | 'graph' | 'frameStyle' | 'dataText';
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
  parent?: { send(event: { type: 'began' | 'restart' | 'pick'; data?: unknown }): void };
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

export type WorkbenchState = 'listing' | 'rendered' | 'live.compiling' | 'live.waiting' | 'live.compiled' | 'live.failed' | 'live.ready';
export type WorkbenchEventName = 'reported' | 'marked' | 'began' | 'sharerReady' | 'chooseExample' | 'hashChanged' | 'editLucy' | 'editHost' | 'key' | 'scrollLucy' | 'scrollHost' | 'option' | 'sourceTab' | 'outputTab' | 'goTo' | 'restart' | 'pick' | 'share';
export type WorkbenchContextKey = 'examples' | 'exampleIndex' | 'reports' | 'report' | 'locked' | 'runHidden' | 'shareHidden' | 'optionsHidden' | 'notCustom' | 'lucy' | 'host' | 'example' | 'hint' | 'lucyLines' | 'hostLines' | 'outputTab' | 'selectedRun' | 'selectedJs' | 'selectedDts' | 'selectedTs' | 'classRun' | 'classJs' | 'classDts' | 'classTs' | 'hideRun' | 'hideJs' | 'hideDts' | 'hideTs' | 'watcher' | 'sharers' | 'markSet' | 'session' | 'sharer' | 'factory' | 'lucyShift' | 'lucyGutterShift' | 'marksShift' | 'hostShift' | 'hostGutterShift' | 'target' | 'hydrate' | 'sourceTab' | 'selectedLucy' | 'selectedHost' | 'classLucy' | 'classHost' | 'hideLucy' | 'hideHost' | 'sessions' | 'result' | 'diagnostics' | 'status' | 'js' | 'dts' | 'ts' | 'outputClass' | 'markSets' | 'ran' | 'ranHost';
export interface WorkbenchInput {
  full: unknown;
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
export type ReportProps = Partial<Record<ReportContextKey, unknown>> & ReportInput;
export declare const Report: (props: ReportProps) => unknown;
export type MarkProps = Record<string, unknown> & MarkInput;
export declare const Mark: (props: MarkProps) => unknown;
export type MarkSetProps = Partial<Record<MarkSetContextKey, unknown>> & MarkSetInput;
export declare const MarkSet: (props: MarkSetProps) => unknown;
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
