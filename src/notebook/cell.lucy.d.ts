export type ProblemState = 'shown';
export interface ProblemInput {
  severity: unknown;
  where: unknown;
  text: unknown;
}

export interface CreateProblemOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<string, any> & ProblemInput = Record<string, any> & ProblemInput, TEvent extends { type: string } = { type: string }> {
  context: Partial<TContext> & ProblemInput;
}

export interface ProblemMachine<TContext extends Record<string, any> & ProblemInput = Record<string, any> & ProblemInput, TEvent extends { type: string } = { type: string }> {
  state: ProblemState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: ProblemMachine<TContext, TEvent>) => void): () => void;
  start(): ProblemMachine<TContext, TEvent>;
  stop(): void;
}

export interface ProblemServerMachine<TContext extends Record<string, any> & ProblemInput = Record<string, any> & ProblemInput, TEvent extends { type: string } = { type: string }> {
  state: ProblemState;
  context: TContext;
  render(): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: ProblemServerMachine<TContext, TEvent>) => void): () => void;
  start(): ProblemServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createProblem<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<string, any> & ProblemInput = Record<string, any> & ProblemInput, TEvent extends { type: string } = { type: string }>(options: CreateProblemOptions<TSide, TContext, TEvent>): TSide extends 'ssr' ? ProblemServerMachine<TContext, TEvent> : ProblemMachine<TContext, TEvent>;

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

export type SessionState = 'introducing' | 'running';
export type SessionEventName = 'frameReady' | 'started' | 'graph' | 'reacted' | 'update' | 'log' | 'crashed' | 'resized' | 'typed' | 'fire' | 'restart' | 'pick';
export type SessionContextKey = 'doc' | 'stateText' | 'finished' | 'hasView' | 'noGraph' | 'noEventsNote' | 'single' | 'buttons' | 'options' | 'link' | 'state' | 'log' | 'diagram' | 'frameStyle' | 'dataText';
export interface SessionInput {
  js: unknown;
  host: unknown;
  factory: unknown;
  factories: unknown;
  events: unknown;
  frame: unknown;
}
export interface SessionRefs {
  state: HTMLOutputElement | null;
  frame: HTMLIFrameElement | null;
}

export interface CreateSessionOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<SessionContextKey, any> & SessionInput = Record<SessionContextKey, any> & SessionInput, TEvent extends { type: SessionEventName } = { type: SessionEventName }> {
  context: Partial<TContext> & SessionInput;
  parent?: { send(event: { type: 'nothing' | 'restart' | 'pick'; data?: unknown }): void };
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

export type CellState = 'rendered' | 'live.idle' | 'live.waiting' | 'live.compiling' | 'live.compiled' | 'live.checked' | 'live.running' | 'live.failed';
export type CellEventName = 'takeOver' | 'edit' | 'key' | 'pointer' | 'focus' | 'blur' | 'reset' | 'run' | 'toggled' | 'nothing' | 'restart' | 'pick' | 'near';
export type CellContextKey = 'source' | 'sourceHtml' | 'resetHidden' | 'playground' | 'force' | 'writing' | 'focused' | 'jsHtml' | 'dtsHtml' | 'outHidden' | 'status' | 'sessions' | 'factory' | 'locked' | 'count' | 'result' | 'error' | 'problems' | 'dts' | 'js' | 'summary';
export interface CellInput {
  count?: string;
  status?: string;
  resetHidden?: boolean;
  locked?: boolean;
  outHidden?: boolean;
  summary?: string;
  js?: string;
  dts?: string;
}
export interface CellRefs {
  editor: HTMLTextAreaElement | null;
  compiled: HTMLDetailsElement | null;
}

export type CreateCellOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<CellContextKey, any> & CellInput = Record<CellContextKey, any> & CellInput, TEvent extends { type: CellEventName } = { type: CellEventName }> = {
  context?: Partial<TContext> & CellInput;
} & (TSide extends 'ssr' ? unknown : { hydrate: ParentNode });

export interface CellMachine<TContext extends Record<CellContextKey, any> & CellInput = Record<CellContextKey, any> & CellInput, TEvent extends { type: CellEventName } = { type: CellEventName }> {
  state: CellState;
  context: TContext;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: CellMachine<TContext, TEvent>) => void): () => void;
  start(): CellMachine<TContext, TEvent>;
  stop(): void;
}

export interface CellServerMachine<TContext extends Record<CellContextKey, any> & CellInput = Record<CellContextKey, any> & CellInput, TEvent extends { type: CellEventName } = { type: CellEventName }> {
  state: CellState;
  context: TContext;
  render(): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: CellServerMachine<TContext, TEvent>) => void): () => void;
  start(): CellServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createCell<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<CellContextKey, any> & CellInput = Record<CellContextKey, any> & CellInput, TEvent extends { type: CellEventName } = { type: CellEventName }>(...options: TSide extends 'ssr' ? [options?: CreateCellOptions<TSide, TContext, TEvent>] : [options: CreateCellOptions<TSide, TContext, TEvent>]): TSide extends 'ssr' ? CellServerMachine<TContext, TEvent> : CellMachine<TContext, TEvent>;

// Each machine with a view as a component: its props are its context.
export type ProblemProps = Record<string, unknown> & ProblemInput;
export declare const Problem: (props: ProblemProps) => unknown;
export type EntryProps = Record<string, unknown> & EntryInput;
export declare const Entry: (props: EntryProps) => unknown;
export type EventButtonProps = Record<string, unknown> & EventButtonInput;
export declare const EventButton: (props: EventButtonProps) => unknown;
export type FactoryOptionProps = Record<string, unknown> & FactoryOptionInput;
export declare const FactoryOption: (props: FactoryOptionProps) => unknown;
export type SessionProps = Partial<Record<SessionContextKey, unknown>> & SessionInput;
export declare const Session: (props: SessionProps) => unknown;
export type CellProps = Partial<Record<CellContextKey, unknown>> & CellInput;
export declare const Cell: (props: CellProps) => unknown;
