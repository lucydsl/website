export type OutLineState = 'shown';
export interface OutLineInput {
  className: unknown;
  text: unknown;
}

export interface CreateOutLineOptions<TContext extends Record<string, any> & OutLineInput, TEvent extends { type: string }> {
  context: TContext;
}

export interface OutLineMachine<TContext extends Record<string, any> & OutLineInput, TEvent extends { type: string }> {
  state: OutLineState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: OutLineMachine<TContext, TEvent>) => void): () => void;
  start(): OutLineMachine<TContext, TEvent>;
  stop(): void;
}

export function createOutLine<TContext extends Record<string, any> & OutLineInput = Record<string, any> & OutLineInput, TEvent extends { type: string } = { type: string }>(options: CreateOutLineOptions<TContext, TEvent>): OutLineMachine<TContext, TEvent>;

export type EntryLineState = 'shown';
export interface EntryLineInput {
  count: unknown;
  name: unknown;
  state: unknown;
  plain: unknown;
  text: unknown;
}

export interface CreateEntryLineOptions<TContext extends Record<string, any> & EntryLineInput, TEvent extends { type: string }> {
  context: TContext;
}

export interface EntryLineMachine<TContext extends Record<string, any> & EntryLineInput, TEvent extends { type: string }> {
  state: EntryLineState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: EntryLineMachine<TContext, TEvent>) => void): () => void;
  start(): EntryLineMachine<TContext, TEvent>;
  stop(): void;
}

export function createEntryLine<TContext extends Record<string, any> & EntryLineInput = Record<string, any> & EntryLineInput, TEvent extends { type: string } = { type: string }>(options: CreateEntryLineOptions<TContext, TEvent>): EntryLineMachine<TContext, TEvent>;

export type CodeLineState = 'shown';
export interface CodeLineInput {
  lang: unknown;
  text: unknown;
}

export interface CreateCodeLineOptions<TContext extends Record<string, any> & CodeLineInput, TEvent extends { type: string }> {
  context: TContext;
}

export interface CodeLineMachine<TContext extends Record<string, any> & CodeLineInput, TEvent extends { type: string }> {
  state: CodeLineState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: CodeLineMachine<TContext, TEvent>) => void): () => void;
  start(): CodeLineMachine<TContext, TEvent>;
  stop(): void;
}

export function createCodeLine<TContext extends Record<string, any> & CodeLineInput = Record<string, any> & CodeLineInput, TEvent extends { type: string } = { type: string }>(options: CreateCodeLineOptions<TContext, TEvent>): CodeLineMachine<TContext, TEvent>;

export type IntroLineState = 'shown';

export interface CreateIntroLineOptions<TContext extends Record<string, any>, TEvent extends { type: string }> {
  context?: TContext;
}

export interface IntroLineMachine<TContext extends Record<string, any>, TEvent extends { type: string }> {
  state: IntroLineState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: IntroLineMachine<TContext, TEvent>) => void): () => void;
  start(): IntroLineMachine<TContext, TEvent>;
  stop(): void;
}

export function createIntroLine<TContext extends Record<string, any> = Record<string, any>, TEvent extends { type: string } = { type: string }>(options?: CreateIntroLineOptions<TContext, TEvent>): IntroLineMachine<TContext, TEvent>;

export type ScreenState = 'introducing' | 'opening' | 'ready';
export type ScreenEventName = 'print';
export type ScreenContextKey = 'lines' | 'openingIndex';
export interface ScreenInput {
  opening: unknown;
}

export interface CreateScreenOptions<TContext extends Record<ScreenContextKey, any> & ScreenInput, TEvent extends { type: ScreenEventName }> {
  context: TContext;
  parent?: { send(event: { type: 'screenReady'; data?: unknown }): void };
}

export interface ScreenMachine<TContext extends Record<ScreenContextKey, any> & ScreenInput, TEvent extends { type: ScreenEventName }> {
  state: ScreenState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: ScreenMachine<TContext, TEvent>) => void): () => void;
  start(): ScreenMachine<TContext, TEvent>;
  stop(): void;
}

export function createScreen<TContext extends Record<ScreenContextKey, any> & ScreenInput = Record<ScreenContextKey, any> & ScreenInput, TEvent extends { type: ScreenEventName } = { type: ScreenEventName }>(options: CreateScreenOptions<TContext, TEvent>): ScreenMachine<TContext, TEvent>;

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

export type KeypadState = 'introducing' | 'filling' | 'ready';
export type KeypadEventName = 'pressed';
export type KeypadContextKey = 'buttons' | 'keyIndex';
export interface KeypadInput {
  keys: unknown;
  locked: unknown;
}

export interface CreateKeypadOptions<TContext extends Record<KeypadContextKey, any> & KeypadInput, TEvent extends { type: KeypadEventName }> {
  context: TContext;
  parent?: { send(event: { type: 'keypadReady' | 'pressed'; data?: unknown }): void };
}

export interface KeypadMachine<TContext extends Record<KeypadContextKey, any> & KeypadInput, TEvent extends { type: KeypadEventName }> {
  state: KeypadState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: KeypadMachine<TContext, TEvent>) => void): () => void;
  start(): KeypadMachine<TContext, TEvent>;
  stop(): void;
}

export function createKeypad<TContext extends Record<KeypadContextKey, any> & KeypadInput = Record<KeypadContextKey, any> & KeypadInput, TEvent extends { type: KeypadEventName } = { type: KeypadEventName }>(options: CreateKeypadOptions<TContext, TEvent>): KeypadMachine<TContext, TEvent>;

export type ConsoleState = 'rendered' | 'live.starting' | 'live.ready' | 'live.executing' | 'live.printing' | 'live.applying' | 'live.editing' | 'live.sending';
export type ConsoleEventName = 'screenReady' | 'keypadReady' | 'compilerReady' | 'clear' | 'started' | 'graph' | 'reacted' | 'update' | 'log' | 'crashed' | 'resized' | 'submit' | 'pressed' | 'help' | 'key' | 'drafting' | 'draftKey' | 'runDraft' | 'cancelDraft';
export type ConsoleContextKey = 'status' | 'placeholder' | 'locked' | 'runningName' | 'runningState' | 'notRunning' | 'machineHidden' | 'noGraph' | 'noView' | 'screens' | 'keypads' | 'screen' | 'keypad' | 'loader' | 'quiet' | 'machineState' | 'machineContext' | 'machineDone' | 'graph' | 'frameStyle' | 'result' | 'command' | 'inputValue' | 'history' | 'back' | 'lineIndex' | 'events' | 'frame' | 'frameTitle' | 'doc' | 'link' | 'draft' | 'draftRows' | 'draftLabel' | 'draftHost' | 'editing' | 'scratch' | 'scratchHost';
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
export type OutLineProps = Record<string, unknown> & OutLineInput;
export declare const OutLine: (props: OutLineProps) => unknown;
export type EntryLineProps = Record<string, unknown> & EntryLineInput;
export declare const EntryLine: (props: EntryLineProps) => unknown;
export type CodeLineProps = Record<string, unknown> & CodeLineInput;
export declare const CodeLine: (props: CodeLineProps) => unknown;
export type IntroLineProps = Record<string, unknown>;
export declare const IntroLine: (props: IntroLineProps) => unknown;
export type ScreenProps = Partial<Record<ScreenContextKey, unknown>> & ScreenInput;
export declare const Screen: (props: ScreenProps) => unknown;
export type KeyButtonProps = Record<string, unknown> & KeyButtonInput;
export declare const KeyButton: (props: KeyButtonProps) => unknown;
export type KeypadProps = Partial<Record<KeypadContextKey, unknown>> & KeypadInput;
export declare const Keypad: (props: KeypadProps) => unknown;
export type ConsoleProps = Partial<Record<ConsoleContextKey, unknown>> & ConsoleInput;
export declare const Console: (props: ConsoleProps) => unknown;
