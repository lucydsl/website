export type LineState = 'choosing' | 'intro' | 'entry' | 'code' | 'out';
export interface LineInput {
  line: unknown;
}

export interface CreateLineOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<string, any> & LineInput = Record<string, any> & LineInput, TEvent extends { type: string } = { type: string }> {
  context: Partial<TContext> & LineInput;
}

export interface LineMachine<TContext extends Record<string, any> & LineInput = Record<string, any> & LineInput, TEvent extends { type: string } = { type: string }> {
  state: LineState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: LineMachine<TContext, TEvent>) => void): () => void;
  start(): LineMachine<TContext, TEvent>;
  stop(): void;
}

export interface LineServerMachine<TContext extends Record<string, any> & LineInput = Record<string, any> & LineInput, TEvent extends { type: string } = { type: string }> {
  state: LineState;
  context: TContext;
  render(): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: LineServerMachine<TContext, TEvent>) => void): () => void;
  start(): LineServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createLine<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<string, any> & LineInput = Record<string, any> & LineInput, TEvent extends { type: string } = { type: string }>(options: CreateLineOptions<TSide, TContext, TEvent>): TSide extends 'ssr' ? LineServerMachine<TContext, TEvent> : LineMachine<TContext, TEvent>;

export type KeyButtonState = 'ready';
export type KeyButtonEventName = 'click';
export interface KeyButtonInput {
  label: unknown;
  modifier: unknown;
  locked: unknown;
}

export interface CreateKeyButtonOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<string, any> & KeyButtonInput = Record<string, any> & KeyButtonInput, TEvent extends { type: KeyButtonEventName } = { type: KeyButtonEventName }> {
  context: Partial<TContext> & KeyButtonInput;
  parent?: { send(event: { type: 'pressed'; data?: unknown }): void };
}

export interface KeyButtonMachine<TContext extends Record<string, any> & KeyButtonInput = Record<string, any> & KeyButtonInput, TEvent extends { type: KeyButtonEventName } = { type: KeyButtonEventName }> {
  state: KeyButtonState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: KeyButtonMachine<TContext, TEvent>) => void): () => void;
  start(): KeyButtonMachine<TContext, TEvent>;
  stop(): void;
}

export interface KeyButtonServerMachine<TContext extends Record<string, any> & KeyButtonInput = Record<string, any> & KeyButtonInput, TEvent extends { type: KeyButtonEventName } = { type: KeyButtonEventName }> {
  state: KeyButtonState;
  context: TContext;
  render(): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: KeyButtonServerMachine<TContext, TEvent>) => void): () => void;
  start(): KeyButtonServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createKeyButton<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<string, any> & KeyButtonInput = Record<string, any> & KeyButtonInput, TEvent extends { type: KeyButtonEventName } = { type: KeyButtonEventName }>(options: CreateKeyButtonOptions<TSide, TContext, TEvent>): TSide extends 'ssr' ? KeyButtonServerMachine<TContext, TEvent> : KeyButtonMachine<TContext, TEvent>;

export type ConsoleState = 'rendered' | 'live.starting' | 'live.ready' | 'live.executing' | 'live.printing' | 'live.applying' | 'live.editing' | 'live.sending';
export type ConsoleEventName = 'compilerReady' | 'clear' | 'started' | 'frameReady' | 'graph' | 'reacted' | 'update' | 'log' | 'crashed' | 'resized' | 'submit' | 'pressed' | 'help' | 'key' | 'drafting' | 'draftKey' | 'runDraft' | 'cancelDraft';
export type ConsoleContextKey = 'status' | 'placeholder' | 'locked' | 'runningName' | 'runningState' | 'notRunning' | 'machineHidden' | 'noGraph' | 'hasView' | 'lines' | 'keys' | 'loader' | 'quiet' | 'machineState' | 'machineContext' | 'machineDone' | 'diagram' | 'frameStyle' | 'result' | 'command' | 'inputValue' | 'history' | 'back' | 'events' | 'frame' | 'frameTitle' | 'running' | 'doc' | 'link' | 'draft' | 'draftRows' | 'draftLabel' | 'draftHost' | 'editing' | 'scratch' | 'scratchHost';
export interface ConsoleInput {
  toggle: unknown;
}
export interface ConsoleRefs {
  frame: HTMLIFrameElement | null;
  prompt: HTMLInputElement | null;
  draft: HTMLTextAreaElement | null;
}

export type CreateConsoleOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<ConsoleContextKey, any> & ConsoleInput = Record<ConsoleContextKey, any> & ConsoleInput, TEvent extends { type: ConsoleEventName } = { type: ConsoleEventName }> = {
  context: Partial<TContext> & ConsoleInput;
} & (TSide extends 'ssr' ? unknown : { hydrate: ParentNode });

export interface ConsoleMachine<TContext extends Record<ConsoleContextKey, any> & ConsoleInput = Record<ConsoleContextKey, any> & ConsoleInput, TEvent extends { type: ConsoleEventName } = { type: ConsoleEventName }> {
  state: ConsoleState;
  context: TContext;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: ConsoleMachine<TContext, TEvent>) => void): () => void;
  start(): ConsoleMachine<TContext, TEvent>;
  stop(): void;
}

export interface ConsoleServerMachine<TContext extends Record<ConsoleContextKey, any> & ConsoleInput = Record<ConsoleContextKey, any> & ConsoleInput, TEvent extends { type: ConsoleEventName } = { type: ConsoleEventName }> {
  state: ConsoleState;
  context: TContext;
  render(): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: ConsoleServerMachine<TContext, TEvent>) => void): () => void;
  start(): ConsoleServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createConsole<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<ConsoleContextKey, any> & ConsoleInput = Record<ConsoleContextKey, any> & ConsoleInput, TEvent extends { type: ConsoleEventName } = { type: ConsoleEventName }>(options: CreateConsoleOptions<TSide, TContext, TEvent>): TSide extends 'ssr' ? ConsoleServerMachine<TContext, TEvent> : ConsoleMachine<TContext, TEvent>;

// Each machine with a view as a component: its props are its context.
export type LineProps = Record<string, unknown> & LineInput;
export declare const Line: (props: LineProps) => unknown;
export type KeyButtonProps = Record<string, unknown> & KeyButtonInput;
export declare const KeyButton: (props: KeyButtonProps) => unknown;
export type ConsoleProps = Partial<Record<ConsoleContextKey, unknown>> & ConsoleInput;
export declare const Console: (props: ConsoleProps) => unknown;
