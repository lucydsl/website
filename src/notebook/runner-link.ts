// The link from the runner in a sandboxed iframe (src/workbench/runner.js)
// to the machine that shows it (a cell's session, the console, the
// playground's session). It's an actor the machine spawns: it hears the
// page's messages, keeps the ones from the frame with its name, and sends
// them on as events. The machine posts to the runner itself, through the
// iframe's ref (postToFrame in kernel.ts), and stops the link with
// stop(link) when it's done with it.
interface Parent {
  send(event: { type: string; data?: unknown }): void;
}

// The runner's messages, as the machine's events. "ready", "event" and
// "error" are renamed, as a machine has a ready state, and an invoke an
// error event of its own.
const events: Record<string, string> = {
  ready: 'frameReady',
  started: 'started',
  graph: 'graph',
  event: 'reacted',
  update: 'update',
  log: 'log',
  error: 'crashed',
  height: 'resized',
};

export function runnerLink({ context, parent }: { context: { frame: string }; parent: Parent }) {
  const hear = (message: MessageEvent) => {
    const data = message.data;
    if (!data?.lucyRunner || data.frame !== context.frame || !events[data.type]) return;
    parent.send({ type: events[data.type], data });
  };
  const link = {
    state: 'listening',
    context,
    start() {
      addEventListener('message', hear);
      return link;
    },
    stop() {
      removeEventListener('message', hear);
    },
    send() {},
    subscribe: () => () => {},
  };
  return link;
}
