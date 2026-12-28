export type QueryState = 'starting' | 'live';
export type QueryEventName = 'frame';
export type QueryContextKey = 'ticker' | 'sample' | 'elapsed' | 'className' | 'text';

export interface CreateQueryOptions<TContext extends Record<QueryContextKey, any> = Record<QueryContextKey, any>, TEvent extends { type: QueryEventName } = { type: QueryEventName }> {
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

export function createQuery<TContext extends Record<QueryContextKey, any> = Record<QueryContextKey, any>, TEvent extends { type: QueryEventName } = { type: QueryEventName }>(options?: CreateQueryOptions<TContext, TEvent>): QueryMachine<TContext, TEvent>;

export type DatabaseState = 'starting' | 'filling' | 'live';
export type DatabaseEventName = 'frame';
export type DatabaseContextKey = 'ticker' | 'queries' | 'count' | 'countClass';
export interface DatabaseInput {
  name: unknown;
}

export interface CreateDatabaseOptions<TContext extends Record<DatabaseContextKey, any> & DatabaseInput = Record<DatabaseContextKey, any> & DatabaseInput, TEvent extends { type: DatabaseEventName } = { type: DatabaseEventName }> {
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

export function createDatabase<TContext extends Record<DatabaseContextKey, any> & DatabaseInput = Record<DatabaseContextKey, any> & DatabaseInput, TEvent extends { type: DatabaseEventName } = { type: DatabaseEventName }>(options: CreateDatabaseOptions<TContext, TEvent>): DatabaseMachine<TContext, TEvent>;

export type DbmonState = 'starting' | 'filling' | 'running';
export type DbmonEventName = 'frame' | 'mutate';
export type DbmonContextKey = 'ticker' | 'mutations' | 'databases' | 'fps';

export interface CreateDbmonOptions<TContext extends Record<DbmonContextKey, any> = Record<DbmonContextKey, any>, TEvent extends { type: DbmonEventName } = { type: DbmonEventName }> {
  context?: Partial<TContext>;
  hydrate: ParentNode;
}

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

export function createDbmon<TContext extends Record<DbmonContextKey, any> = Record<DbmonContextKey, any>, TEvent extends { type: DbmonEventName } = { type: DbmonEventName }>(options: CreateDbmonOptions<TContext, TEvent>): DbmonMachine<TContext, TEvent>;

// Each machine with a view as a component: its props are its context.
export type QueryProps = Partial<Record<QueryContextKey, unknown>>;
export declare const Query: (props: QueryProps) => unknown;
export type DatabaseProps = Partial<Record<DatabaseContextKey, unknown>> & DatabaseInput;
export declare const Database: (props: DatabaseProps) => unknown;
export type DbmonProps = Partial<Record<DbmonContextKey, unknown>>;
export declare const Dbmon: (props: DbmonProps) => unknown;
