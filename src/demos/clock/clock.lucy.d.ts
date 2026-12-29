export type ClockState = 'running';
export type ClockEventName = 'frame';
export type ClockContextKey = 'frames' | 'subsecond' | 'second' | 'minute' | 'hour';

export type CreateClockOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<ClockContextKey, any> = Record<ClockContextKey, any>, TEvent extends { type: ClockEventName } = { type: ClockEventName }> = {
  context?: Partial<TContext>;
} & (TSide extends 'ssr' ? unknown : { hydrate: ParentNode });

export interface ClockMachine<TContext extends Record<ClockContextKey, any> = Record<ClockContextKey, any>, TEvent extends { type: ClockEventName } = { type: ClockEventName }> {
  state: ClockState;
  context: TContext;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: ClockMachine<TContext, TEvent>) => void): () => void;
  start(): ClockMachine<TContext, TEvent>;
  stop(): void;
}

export interface ClockServerMachine<TContext extends Record<ClockContextKey, any> = Record<ClockContextKey, any>, TEvent extends { type: ClockEventName } = { type: ClockEventName }> {
  state: ClockState;
  context: TContext;
  render(): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: ClockServerMachine<TContext, TEvent>) => void): () => void;
  start(): ClockServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createClock<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<ClockContextKey, any> = Record<ClockContextKey, any>, TEvent extends { type: ClockEventName } = { type: ClockEventName }>(...options: TSide extends 'ssr' ? [options?: CreateClockOptions<TSide, TContext, TEvent>] : [options: CreateClockOptions<TSide, TContext, TEvent>]): TSide extends 'ssr' ? ClockServerMachine<TContext, TEvent> : ClockMachine<TContext, TEvent>;

// Each machine with a view as a component: its props are its context.
export type ClockProps = Partial<Record<ClockContextKey, unknown>>;
export declare const Clock: (props: ClockProps) => unknown;
