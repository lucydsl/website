export type CounterState = 'counting';
export type CounterEventName = 'add';
export type CounterContextKey = 'count';

export interface CreateCounterOptions<TContext extends Record<CounterContextKey, any>, TEvent extends { type: CounterEventName }> {
  context?: TContext;
  hydrate: ParentNode;
}

export interface CounterMachine<TContext extends Record<CounterContextKey, any>, TEvent extends { type: CounterEventName }> {
  state: CounterState;
  context: TContext;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: CounterMachine<TContext, TEvent>) => void): () => void;
  start(): CounterMachine<TContext, TEvent>;
  stop(): void;
}

export function createCounter<TContext extends Record<CounterContextKey, any> = Record<CounterContextKey, any>, TEvent extends { type: CounterEventName } = { type: CounterEventName }>(options: CreateCounterOptions<TContext, TEvent>): CounterMachine<TContext, TEvent>;

// Each machine with a view as a component: its props are its context.
export type CounterProps = Partial<Record<CounterContextKey, unknown>>;
export declare const Counter: (props: CounterProps) => unknown;
