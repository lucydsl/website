export type MenuState = 'ready';
export type MenuEventName = 'key';
export interface MenuRefs {
  menu: HTMLDetailsElement | null;
  button: HTMLElement | null;
}

export type CreateMenuOptions<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<string, any> = Record<string, any>, TEvent extends { type: MenuEventName } = { type: MenuEventName }> = {
  context?: Partial<TContext>;
} & (TSide extends 'ssr' ? unknown : { hydrate: ParentNode });

export interface MenuMachine<TContext extends Record<string, any> = Record<string, any>, TEvent extends { type: MenuEventName } = { type: MenuEventName }> {
  state: MenuState;
  context: TContext;
  nodes: ChildNode[];
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: MenuMachine<TContext, TEvent>) => void): () => void;
  start(): MenuMachine<TContext, TEvent>;
  stop(): void;
}

export interface MenuServerMachine<TContext extends Record<string, any> = Record<string, any>, TEvent extends { type: MenuEventName } = { type: MenuEventName }> {
  state: MenuState;
  context: TContext;
  render(): string;
  send(event: TEvent | TEvent['type']): void;
  subscribe(listener: (machine: MenuServerMachine<TContext, TEvent>) => void): () => void;
  start(): MenuServerMachine<TContext, TEvent>;
  stop(): void;
}

export function createMenu<TSide extends 'dom' | 'ssr' = 'dom', TContext extends Record<string, any> = Record<string, any>, TEvent extends { type: MenuEventName } = { type: MenuEventName }>(...options: TSide extends 'ssr' ? [options?: CreateMenuOptions<TSide, TContext, TEvent>] : [options: CreateMenuOptions<TSide, TContext, TEvent>]): TSide extends 'ssr' ? MenuServerMachine<TContext, TEvent> : MenuMachine<TContext, TEvent>;

// Each machine with a view as a component: its props are its context.
export type MenuProps = Record<string, unknown>;
export declare const Menu: (props: MenuProps) => unknown;
