export type ProblemState = 'shown';
export interface ProblemInput {
  className: unknown;
  where: unknown;
  text: unknown;
}

export interface CreateProblemOptions<TContext extends Record<string, any> & ProblemInput, TEvent extends { type: string }> {
  context: TContext;
}

export interface ProblemMachine<TContext extends Record<string, any> & ProblemInput, TEvent extends { type: string }> {
  state: ProblemState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: ProblemMachine<TContext, TEvent>) => void): () => void;
  start(): ProblemMachine<TContext, TEvent>;
  stop(): void;
}

export function createProblem<TContext extends Record<string, any> & ProblemInput = Record<string, any> & ProblemInput, TEvent extends { type: string } = { type: string }>(options: CreateProblemOptions<TContext, TEvent>): ProblemMachine<TContext, TEvent>;

export type ReportState = 'introducing' | 'filling' | 'shown';
export type ReportContextKey = 'problems' | 'index';
export interface ReportInput {
  diagnostics: unknown;
}

export interface CreateReportOptions<TContext extends Record<ReportContextKey, any> & ReportInput, TEvent extends { type: string }> {
  context: TContext;
  parent?: { send(event: { type: 'reported'; data?: unknown }): void };
}

export interface ReportMachine<TContext extends Record<ReportContextKey, any> & ReportInput, TEvent extends { type: string }> {
  state: ReportState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: ReportMachine<TContext, TEvent>) => void): () => void;
  start(): ReportMachine<TContext, TEvent>;
  stop(): void;
}

export function createReport<TContext extends Record<ReportContextKey, any> & ReportInput = Record<ReportContextKey, any> & ReportInput, TEvent extends { type: string } = { type: string }>(options: CreateReportOptions<TContext, TEvent>): ReportMachine<TContext, TEvent>;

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
export type SessionEventName = 'started' | 'graph' | 'reacted' | 'update' | 'log' | 'crashed' | 'resized' | 'typed' | 'fire' | 'restart' | 'pick';
export type SessionContextKey = 'stateText' | 'stateClass' | 'notDone' | 'noView' | 'noGraph' | 'noEvents' | 'noEventsNote' | 'single' | 'buttons' | 'eventIndex' | 'options' | 'optionIndex' | 'link' | 'state' | 'log' | 'graph' | 'frameStyle' | 'dataText';
export interface SessionInput {
  js: unknown;
  host: unknown;
  factory: unknown;
  factories: unknown;
  events: unknown;
  frame: unknown;
  doc: unknown;
}

export interface CreateSessionOptions<TContext extends Record<SessionContextKey, any> & SessionInput, TEvent extends { type: SessionEventName }> {
  context: TContext;
  parent?: { send(event: { type: 'began' | 'nothing' | 'restart' | 'pick'; data?: unknown }): void };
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

export type CellState = 'rendered' | 'live.idle' | 'live.waiting' | 'live.compiling' | 'live.compiled' | 'live.checked' | 'live.running' | 'live.failed';
export type CellEventName = 'takeOver' | 'edit' | 'key' | 'pointer' | 'focus' | 'blur' | 'reset' | 'run' | 'began' | 'reported' | 'nothing' | 'restart' | 'pick' | 'near';
export type CellContextKey = 'source' | 'resetHidden' | 'playground' | 'force' | 'writing' | 'focused' | 'cellClass' | 'session' | 'report' | 'outHidden' | 'status' | 'sessions' | 'factory' | 'locked' | 'count' | 'result' | 'failed' | 'reports' | 'dts' | 'js' | 'summary';

export interface CreateCellOptions<TContext extends Record<CellContextKey, any>, TEvent extends { type: CellEventName }> {
  context?: TContext;
  hydrate: ParentNode;
}

export interface CellMachine<TContext extends Record<CellContextKey, any>, TEvent extends { type: CellEventName }> {
  state: CellState;
  context: TContext;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: CellMachine<TContext, TEvent>) => void): () => void;
  start(): CellMachine<TContext, TEvent>;
  stop(): void;
}

export function createCell<TContext extends Record<CellContextKey, any> = Record<CellContextKey, any>, TEvent extends { type: CellEventName } = { type: CellEventName }>(options: CreateCellOptions<TContext, TEvent>): CellMachine<TContext, TEvent>;

// Each machine with a view as a component: its props are its context.
export type ProblemProps = Record<string, unknown> & ProblemInput;
export declare const Problem: (props: ProblemProps) => unknown;
export type ReportProps = Partial<Record<ReportContextKey, unknown>> & ReportInput;
export declare const Report: (props: ReportProps) => unknown;
export type EntryProps = Record<string, unknown> & EntryInput;
export declare const Entry: (props: EntryProps) => unknown;
export type EventButtonProps = Record<string, unknown> & EventButtonInput;
export declare const EventButton: (props: EventButtonProps) => unknown;
export type FactoryOptionProps = Record<string, unknown> & FactoryOptionInput;
export declare const FactoryOption: (props: FactoryOptionProps) => unknown;
export type SessionProps = Partial<Record<SessionContextKey, unknown>> & SessionInput;
export declare const Session: (props: SessionProps) => unknown;
export type CellProps = Partial<Record<CellContextKey, unknown>>;
export declare const Cell: (props: CellProps) => unknown;
