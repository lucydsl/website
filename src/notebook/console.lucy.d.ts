export type LineState = 'choosing' | 'intro' | 'entry' | 'code' | 'out';
export interface LineInput {
  line: unknown;
}

export interface CreateLineOptions<TContext extends Record<string, any> & LineInput, TEvent extends { type: string }> {
  context: TContext;
}

export interface LineMachine<TContext extends Record<string, any> & LineInput, TEvent extends { type: string }> {
  state: LineState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: LineMachine<TContext, TEvent>) => void): () => void;
  start(): LineMachine<TContext, TEvent>;
  stop(): void;
}

export function createLine<TContext extends Record<string, any> & LineInput = Record<string, any> & LineInput, TEvent extends { type: string } = { type: string }>(options: CreateLineOptions<TContext, TEvent>): LineMachine<TContext, TEvent>;

export type KeyButtonState = 'ready';
export type KeyButtonEventName = 'click';
export interface KeyButtonInput {
  label: unknown;
  className: unknown;
  locked: unknown;
}

export interface CreateKeyButtonOptions<TContext extends Record<string, any> & KeyButtonInput, TEvent extends { type: KeyButtonEventName }> {
  context: TContext;
  parent?: { send(event: { type: 'pressed'; data?: unknown }): void };
}

export interface KeyButtonMachine<TContext extends Record<string, any> & KeyButtonInput, TEvent extends { type: KeyButtonEventName }> {
  state: KeyButtonState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: KeyButtonMachine<TContext, TEvent>) => void): () => void;
  start(): KeyButtonMachine<TContext, TEvent>;
  stop(): void;
}

export function createKeyButton<TContext extends Record<string, any> & KeyButtonInput = Record<string, any> & KeyButtonInput, TEvent extends { type: KeyButtonEventName } = { type: KeyButtonEventName }>(options: CreateKeyButtonOptions<TContext, TEvent>): KeyButtonMachine<TContext, TEvent>;

export type ConsoleState = 'rendered' | 'live.starting' | 'live.ready' | 'live.executing' | 'live.printing' | 'live.applying' | 'live.editing' | 'live.sending';
export type ConsoleEventName = 'compilerReady' | 'clear' | 'started' | 'graph' | 'reacted' | 'update' | 'log' | 'crashed' | 'resized' | 'submit' | 'pressed' | 'help' | 'key' | 'drafting' | 'draftKey' | 'runDraft' | 'cancelDraft';
export type ConsoleContextKey = 'status' | 'placeholder' | 'locked' | 'runningName' | 'runningState' | 'notRunning' | 'machineHidden' | 'noGraph' | 'hasView' | 'lines' | 'keys' | 'loader' | 'quiet' | 'machineState' | 'machineContext' | 'machineDone' | 'graph' | 'frameStyle' | 'result' | 'command' | 'inputValue' | 'history' | 'back' | 'events' | 'frame' | 'frameTitle' | 'doc' | 'link' | 'draft' | 'draftRows' | 'draftLabel' | 'draftHost' | 'editing' | 'scratch' | 'scratchHost';
export interface ConsoleInput {
  toggle: unknown;
}

export interface CreateConsoleOptions<TContext extends Record<ConsoleContextKey, any> & ConsoleInput, TEvent extends { type: ConsoleEventName }> {
  context: TContext;
  hydrate: ParentNode;
}

export interface ConsoleMachine<TContext extends Record<ConsoleContextKey, any> & ConsoleInput, TEvent extends { type: ConsoleEventName }> {
  state: ConsoleState;
  context: TContext;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: ConsoleMachine<TContext, TEvent>) => void): () => void;
  start(): ConsoleMachine<TContext, TEvent>;
  stop(): void;
}

export function createConsole<TContext extends Record<ConsoleContextKey, any> & ConsoleInput = Record<ConsoleContextKey, any> & ConsoleInput, TEvent extends { type: ConsoleEventName } = { type: ConsoleEventName }>(options: CreateConsoleOptions<TContext, TEvent>): ConsoleMachine<TContext, TEvent>;

// Each machine with a view as a component: its props are its context.
export type LineProps = Record<string, unknown> & LineInput;
export declare const Line: (props: LineProps) => unknown;
export type KeyButtonProps = Record<string, unknown> & KeyButtonInput;
export declare const KeyButton: (props: KeyButtonProps) => unknown;
export type ConsoleProps = Partial<Record<ConsoleContextKey, unknown>> & ConsoleInput;
export declare const Console: (props: ConsoleProps) => unknown;
