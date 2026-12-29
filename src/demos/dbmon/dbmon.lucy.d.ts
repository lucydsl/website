export type QueryState = 'starting' | 'live';
export type QueryEventName = 'frame';
export type QueryContextKey = 'ticker' | 'sample' | 'elapsed' | 'className' | 'text';

export interface CreateQueryOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<QueryContextKey, any> = Record<QueryContextKey, any>, TEvent extends { type: QueryEventName } = { type: QueryEventName }> {
  context?: Partial<TContext>;
}

export interface QueryMachine<TContext extends Record<QueryContextKey, any> = Record<QueryContextKey, any>, TEvent extends { type: QueryEventName } = { type: QueryEventName }> {
  state: QueryState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: QueryMachine<TContext, TEvent>) => void): () => void;
  start(): QueryMachine<TContext, TEvent>;
  stop(): void;
}

export interface QueryServerMachine<TContext extends Record<QueryContextKey, any> = Record<QueryContextKey, any>, TEvent extends { type: QueryEventName } = { type: QueryEventName }> {
  state: QueryState;
  context: TContext;
  render(): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: QueryServerMachine<TContext, TEvent>) => void): () => void;
  start(): QueryServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createQuery<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<QueryContextKey, any> = Record<QueryContextKey, any>, TEvent extends { type: QueryEventName } = { type: QueryEventName }>(options?: CreateQueryOptions<TSide, TContext, TEvent>): TSide extends 'ssr' ? QueryServerMachine<TContext, TEvent> : QueryMachine<TContext, TEvent>;

export type DatabaseState = 'starting' | 'filling' | 'live';
export type DatabaseEventName = 'frame';
export type DatabaseContextKey = 'ticker' | 'queries' | 'count' | 'countClass';
export interface DatabaseInput {
  name: unknown;
}

export interface CreateDatabaseOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<DatabaseContextKey, any> & DatabaseInput = Record<DatabaseContextKey, any> & DatabaseInput, TEvent extends { type: DatabaseEventName } = { type: DatabaseEventName }> {
  context: Partial<TContext> & DatabaseInput;
}

export interface DatabaseMachine<TContext extends Record<DatabaseContextKey, any> & DatabaseInput = Record<DatabaseContextKey, any> & DatabaseInput, TEvent extends { type: DatabaseEventName } = { type: DatabaseEventName }> {
  state: DatabaseState;
  context: TContext;
  dom: DocumentFragment;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: DatabaseMachine<TContext, TEvent>) => void): () => void;
  start(): DatabaseMachine<TContext, TEvent>;
  stop(): void;
}

export interface DatabaseServerMachine<TContext extends Record<DatabaseContextKey, any> & DatabaseInput = Record<DatabaseContextKey, any> & DatabaseInput, TEvent extends { type: DatabaseEventName } = { type: DatabaseEventName }> {
  state: DatabaseState;
  context: TContext;
  render(): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: DatabaseServerMachine<TContext, TEvent>) => void): () => void;
  start(): DatabaseServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createDatabase<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<DatabaseContextKey, any> & DatabaseInput = Record<DatabaseContextKey, any> & DatabaseInput, TEvent extends { type: DatabaseEventName } = { type: DatabaseEventName }>(options: CreateDatabaseOptions<TSide, TContext, TEvent>): TSide extends 'ssr' ? DatabaseServerMachine<TContext, TEvent> : DatabaseMachine<TContext, TEvent>;

export type DbmonState = 'starting' | 'filling' | 'running';
export type DbmonEventName = 'frame' | 'mutate';
export type DbmonContextKey = 'ticker' | 'mutations' | 'databases' | 'fps';

export type CreateDbmonOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<DbmonContextKey, any> = Record<DbmonContextKey, any>, TEvent extends { type: DbmonEventName } = { type: DbmonEventName }> = {
  context?: Partial<TContext>;
} & (TSide extends 'ssr' ? unknown : { hydrate: ParentNode });

export interface DbmonMachine<TContext extends Record<DbmonContextKey, any> = Record<DbmonContextKey, any>, TEvent extends { type: DbmonEventName } = { type: DbmonEventName }> {
  state: DbmonState;
  context: TContext;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: DbmonMachine<TContext, TEvent>) => void): () => void;
  start(): DbmonMachine<TContext, TEvent>;
  stop(): void;
}

export interface DbmonServerMachine<TContext extends Record<DbmonContextKey, any> = Record<DbmonContextKey, any>, TEvent extends { type: DbmonEventName } = { type: DbmonEventName }> {
  state: DbmonState;
  context: TContext;
  render(): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: DbmonServerMachine<TContext, TEvent>) => void): () => void;
  start(): DbmonServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createDbmon<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<DbmonContextKey, any> = Record<DbmonContextKey, any>, TEvent extends { type: DbmonEventName } = { type: DbmonEventName }>(...options: TSide extends 'ssr' ? [options?: CreateDbmonOptions<TSide, TContext, TEvent>] : [options: CreateDbmonOptions<TSide, TContext, TEvent>]): TSide extends 'ssr' ? DbmonServerMachine<TContext, TEvent> : DbmonMachine<TContext, TEvent>;

// Each machine with a view as a component: its props are its context.
export type QueryProps = Partial<Record<QueryContextKey, unknown>>;
export declare const Query: (props: QueryProps) => unknown;
export type DatabaseProps = Partial<Record<DatabaseContextKey, unknown>> & DatabaseInput;
export declare const Database: (props: DatabaseProps) => unknown;
export type DbmonProps = Partial<Record<DbmonContextKey, unknown>>;
export declare const Dbmon: (props: DbmonProps) => unknown;
