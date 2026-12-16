// The link between a session (cell.lucy) and the machine it runs in a
// sandboxed iframe (src/workbench/runner.js). It's an actor the session
// spawns: it hears the runner's messages, from the frame with its name,
// and sends them on to the session as events; and it posts the session's
// events to the runner. The frame's window is only known once the runner
// says it's ready, and then it's given the machine to run.
interface Parent {
  send(event: { type: string; data?: unknown }): void;
}

interface LinkContext {
  frame: string;
  js: string;
  host: string;
  factory: string;
}

// The runner's messages, as the session's events. "event" and "error"
// are renamed, as an invoke has an error event of its own.
const events: Record<string, string> = {
  started: 'started',
  graph: 'graph',
  event: 'reacted',
  update: 'update',
  log: 'log',
  error: 'crashed',
  height: 'resized',
};

export function runnerLink({ context, parent }: { context: LinkContext; parent: Parent }) {
  let port: MessageEventSource | null = null;
  const hear = (message: MessageEvent) => {
    const data = message.data;
    if (!data?.lucyRunner || data.frame !== context.frame) return;
    if (data.type === 'ready') {
      port = message.source;
      port?.postMessage({ type: 'run', js: context.js, host: context.host, factory: context.factory }, { targetOrigin: '*' });
    } else if (events[data.type]) {
      parent.send({ type: events[data.type], data });
    }
  };
  const link = {
    state: 'linked',
    context,
    start() {
      addEventListener('message', hear);
      return link;
    },
    stop() {
      removeEventListener('message', hear);
      port = null;
    },
    // `post` sends the machine an event; `halt` lets the machine go, as a
    // machine can't stop one it keeps in its context (Lucy: home#30).
    send(event: { type: string; data?: unknown }) {
      if (event.type === 'post') port?.postMessage({ type: 'send', event: event.data }, { targetOrigin: '*' });
      else if (event.type === 'halt') link.stop();
    },
    subscribe: () => () => {},
  };
  return link;
}
