export type RunAllState = 'ready';
export type RunAllEventName = 'click';

export interface CreateRunAllOptions<TContext extends Record<string, any> = Record<string, any>, TEvent extends { type: RunAllEventName } = { type: RunAllEventName }> {
  context?: Partial<TContext>;
  hydrate: ParentNode;
}

export interface RunAllMachine<TContext extends Record<string, any> = Record<string, any>, TEvent extends { type: RunAllEventName } = { type: RunAllEventName }> {
  state: RunAllState;
  context: TContext;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: RunAllMachine<TContext, TEvent>) => void): () => void;
  start(): RunAllMachine<TContext, TEvent>;
  stop(): void;
}

export interface RunAllServerMachine<TContext extends Record<string, any> = Record<string, any>, TEvent extends { type: RunAllEventName } = { type: RunAllEventName }> {
  state: RunAllState;
  context: TContext;
  render(): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: RunAllServerMachine<TContext, TEvent>) => void): () => void;
  start(): RunAllServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createRunAll<TContext extends Record<string, any> = Record<string, any>, TEvent extends { type: RunAllEventName } = { type: RunAllEventName }>(options: CreateRunAllOptions<TContext, TEvent>): RunAllMachine<TContext, TEvent>;

// Each machine with a view as a component: its props are its context.
export type RunAllProps = Record<string, unknown>;
export declare const RunAll: (props: RunAllProps) => unknown;
