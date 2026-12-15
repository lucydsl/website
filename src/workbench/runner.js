// The playground's runner. It runs inside a sandboxed iframe (scripts only,
// no same origin), so the code it's given can't reach the page: the
// workbench posts it the compiled module and host.js, and it posts back
// what the machine does. The machine's view, if it has one, is this
// iframe's page.
//
// Messages in:  { type: 'run', js, host, factory }, { type: 'send', event }
// Messages out: { type: 'started' | 'event' | 'update', ... }, { type: 'log', kind, text },
//               { type: 'error', message }, { type: 'height', height }

const post = (message) => parent.postMessage({ lucyRunner: true, ...message }, '*');
const log = (kind, text) => post({ type: 'log', kind, text });

// A value as text for the context pane: machines and DOM events by name,
// as they can't be shown (or sent) whole.
function describe(value, depth = 0) {
  if (value === undefined) return undefined;
  if (value === null || typeof value !== 'object') {
    return typeof value === 'function' ? '‹function›' : value;
  }
  if (typeof value.send === 'function' && 'state' in value) return `‹machine in '${value.state}'›`;
  if (typeof Event !== 'undefined' && value instanceof Event) return `‹${value.constructor.name} ${value.type}›`;
  if (typeof Node !== 'undefined' && value instanceof Node) return `‹${value.nodeName.toLowerCase()}›`;
  if (depth > 4) return '…';
  if (Array.isArray(value)) return value.map((item) => describe(item, depth + 1));
  const out = {};
  for (const [key, item] of Object.entries(value)) out[key] = describe(item, depth + 1);
  return out;
}

const show = (value) => JSON.stringify(describe(value), null, 2) ?? 'undefined';

// What host.js doesn't supply, filled in so the machine still runs, each
// saying so in the log the first time.
const told = new Set();
function stand(kind, name) {
  const tell = (text) => {
    if (!told.has(kind + name)) log('note', text);
    told.add(kind + name);
  };
  switch (kind) {
    case 'guards':
      return () => (tell(`guard :${name} isn't in host.js, so it passes.`), true);
    case 'assigns':
      return (context, event) => (tell(`assign :${name} isn't in host.js, so it assigns the event's data.`), event?.data);
    case 'delays':
      return () => (tell(`delay :${name} isn't in host.js, so it's 1 second.`), 1000);
    case 'services':
      return () => (tell(`service :${name} isn't in host.js, so it resolves after a second.`), new Promise((resolve) => setTimeout(resolve, 1000)));
    case 'imports':
      return () => tell(`${name} isn't exported by host.js, so it does nothing and returns undefined.`);
    default:
      return () => tell(`action :${name} isn't in host.js, so it does nothing.`);
  }
}

function supply(host, kind) {
  return new Proxy({}, {
    get: (target, name) => (typeof name !== 'string' ? undefined : name in host ? host[name] : stand(kind, name)),
    has: () => true,
  });
}

// The compiled module imports what `use` names. Every import comes from
// host.js, whatever its path; names host.js lacks get a stand-in.
function linkImports(js) {
  return js.replace(/^import\s+(.+?)\s+from\s+(['"]).*?\2;?$/gm, (line, what) => {
    const parts = [];
    const named = /\{([^}]*)\}/.exec(what);
    const plain = what.replace(/\{[^}]*\}/, '').replace(/,\s*$/, '').trim();
    if (plain) parts.push(`const ${plain} = globalThis.__lucyImports.default;`);
    if (named) {
      const names = named[1].split(',').map((name) => name.trim()).filter(Boolean)
        .map((name) => name.replace(/\s+as\s+/, ': '));
      parts.push(`const { ${names.join(', ')} } = globalThis.__lucyImports;`);
    }
    return parts.join(' ');
  });
}

const moduleUrl = (code) => URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));

let machine;
let depth = 0;

async function run({ js, host, factory }) {
  const view = document.querySelector('.stage');
  let hostModule = {};
  try {
    hostModule = await import(moduleUrl(host || ''));
  } catch (error) {
    log('error', `host.js: ${error.message}`);
  }
  globalThis.__lucyImports = supply(hostModule, 'imports');

  const compiled = await import(moduleUrl(linkImports(js)));
  const create = compiled[factory];
  if (typeof create !== 'function') throw new Error(`The module has no ${factory}.`);

  const context = hostModule.context && typeof hostModule.context === 'object' ? { ...hostModule.context } : {};
  machine = create({
    context,
    actions: supply(hostModule, 'actions'),
    guards: supply(hostModule, 'guards'),
    assigns: supply(hostModule, 'assigns'),
    delays: supply(hostModule, 'delays'),
    services: supply(hostModule, 'services'),
    parent: { send: (event) => log('parent', `sent its parent ${typeof event === 'string' ? event : event.type}`) },
  });

  // Every send, from the workbench or from the view, is reported with what
  // it did. Changes with no send (delays, invokes) are reported by the
  // subscription.
  const send = machine.send;
  let notified = false;
  machine.send = (event) => {
    const before = machine.state + show(machine.context);
    const type = typeof event === 'string' ? event : event.type;
    notified = false;
    depth++;
    try {
      send.call(machine, event);
    } catch (error) {
      log('error', `${type}: ${error.message}`);
    } finally {
      depth--;
    }
    if (depth === 0) {
      post({
        type: 'event',
        event: type,
        handled: notified,
        changed: before !== machine.state + show(machine.context),
        ...snapshot(),
      });
    }
  };
  machine.subscribe(() => {
    notified = true;
    if (depth === 0) post({ type: 'update', ...snapshot() });
  });

  if (machine.dom) view.append(machine.dom);
  // What start() itself changes (entering the initial state, immediate
  // transitions) is reported as where the machine starts, not as an update.
  depth++;
  try {
    machine.start();
  } finally {
    depth--;
  }
  post({ type: 'started', hasView: Boolean(machine.dom), ...snapshot() });
}

const snapshot = () => ({ state: machine.state, done: Boolean(machine.done), context: show(machine.context) });

for (const kind of ['log', 'info', 'warn', 'error']) {
  console[kind] = (...args) => log(kind === 'error' ? 'error' : 'console', args.map((arg) => (typeof arg === 'string' ? arg : show(arg))).join(' '));
}

addEventListener('error', (event) => log('error', event.message));
addEventListener('unhandledrejection', (event) => log('error', String(event.reason?.message ?? event.reason)));

addEventListener('message', (event) => {
  const message = event.data;
  if (message?.type === 'run') {
    run(message).catch((error) => post({ type: 'error', message: error.message }));
  } else if (message?.type === 'send' && machine) {
    machine.send(message.event);
  }
});

new ResizeObserver(() => post({ type: 'height', height: document.documentElement.scrollHeight }))
  .observe(document.body);

post({ type: 'ready' });
