import type { User } from './types';

export type SessionState = 'anonymous' | 'active';
export interface SessionEvents {
  login: { type: 'login'; data: User };
  rename: { type: 'rename'; data: string };
  logout: { type: 'logout' };
}
export type SessionEventName = keyof SessionEvents;
export type SessionEvent = SessionEvents[SessionEventName];
export type SessionContextKey = 'user' | 'name';
export interface SessionEventData {
  user: User;
  name: string;
}

export interface CreateSessionOptions<TContext extends Record<SessionContextKey, any>> {
  context?: { [K in keyof TContext]: K extends keyof SessionEventData ? (SessionEventData[K] extends TContext[K] ? TContext[K] : TContext[K] extends SessionEventData[K] ? never : SessionEventData[K]) : TContext[K] };
  guards: {
    allowed: (context: TContext, event: SessionEvents['login']) => boolean;
  };
}

export interface SessionMachine<TContext extends Record<SessionContextKey, any>> {
  state: SessionState;
  context: TContext;
  send(event: SessionEvent | 'logout'): void;
  subscribe(listener: (machine: SessionMachine<TContext>) => void): () => void;
  start(): SessionMachine<TContext>;
  stop(): void;
}

export function createSession<TContext extends Record<SessionContextKey, any> = Record<SessionContextKey, any>>(options: CreateSessionOptions<TContext>): SessionMachine<TContext>;
