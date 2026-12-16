// The playground's runner. It runs inside a sandboxed iframe (scripts only,
// no same origin), so the code it's given can't reach the page: the
// workbench posts it the compiled module and host.js, and it posts back
// what the machine does. The machine's view, if it has one, is this
// iframe's page.
//
// Messages in:  { type: 'run', js, host, factory }, { type: 'send', event }
// Messages out: { type: 'started' | 'event' | 'update', ... }, { type: 'log', kind, text },
//               { type: 'error', message }, { type: 'height', height },
//               { type: 'graph', graph } (the machine's states and transitions, see explore)

// While explore tries the machine out, what it does isn't reported.
let quiet = false;
// `frame` is the id the page gave this runner (data-frame on <html>), so
// a page with many runners can tell them apart (src/notebook/runner-link.ts).
const frame = document.documentElement.dataset.frame ?? '';
const post = (message) => parent.postMessage({ lucyRunner: true, frame, ...message }, '*');
const log = (kind, text) => quiet || post({ type: 'log', kind, text });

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

  try {
    const graph = await explore(js, factory);
    if (graph) post({ type: 'graph', graph });
  } catch {
    // No diagram, then; the machine still runs.
  }
}

// ----- The state graph -----------------------------------------------------
//
// The machine's states and transitions, found by trying them on the compiled
// code rather than by reading the source. The compiled module keeps a table
// of its states (`const states = { 'red.walk': { countdown() {...} } }`),
// keyed by state path in source order, with each state's events. explore
// imports a second, private copy of the module with that table exposed and
// with stand-ins for everything the host supplies (they do nothing, and
// guards say yes, then no), so nothing real runs. Then for every state and
// event it makes a machine, puts it in the state, sends the event and sees
// where it went. Timers (delays) and promises (invokes) a transition starts
// are caught, not left to run, and fired by hand to see where they lead.
//
// The graph: { states: [path], initial, finals: [path],
//              edges: [{ from, to, label, guarded }] }

async function explore(js, factory) {
  const timers = [];
  const promises = [];
  const nothing = () => {};
  const promise = (kind) => ({
    then(done, failed) {
      promises.push({ kind, done, failed, machine: owner });
      return this;
    },
    catch() {
      return this;
    },
    finally() {
      return this;
    },
  });
  // What an imported function or a service returns: something that works as
  // a promise and as a spawned machine.
  const value = () => {
    const thing = promise('invoke');
    Object.assign(thing, { state: '', context: {}, send: nothing, start: () => thing, stop: nothing, subscribe: () => nothing });
    return thing;
  };
  let guardSays = true;
  let owner;
  const stub = (kind) => new Proxy({}, {
    get: (target, name) => {
      if (typeof name !== 'string') return undefined;
      if (kind === 'guards') return () => guardSays;
      if (kind === 'delays') return () => -1;
      if (kind === 'assigns') return () => undefined;
      if (kind === 'services' || kind === 'imports') return value;
      return nothing;
    },
    has: () => true,
  });

  globalThis.__lucyImports = stub('imports');
  const source = linkImports(js).replace(/\bconst states = \{/g, 'const states = globalThis.__lucyStates = {');
  const module = await import(moduleUrl(source));
  const create = module[factory];
  if (typeof create !== 'function') return undefined;

  const real = { setTimeout, clearTimeout, setInterval, clearInterval, requestAnimationFrame };
  const catchTimer = (kind) => (fn, ms) => {
    if (typeof fn === 'function') timers.push({ kind, fn, ms, machine: owner });
    return 0;
  };
  Object.assign(globalThis, {
    setTimeout: catchTimer('delay'),
    setInterval: catchTimer('every'),
    requestAnimationFrame: catchTimer('frame'),
    clearTimeout: nothing,
    clearInterval: nothing,
  });
  quiet = true;

  const make = () => {
    const machine = create({
      context: {},
      actions: stub('actions'),
      guards: stub('guards'),
      assigns: stub('assigns'),
      delays: stub('delays'),
      services: stub('services'),
      parent: { send: nothing },
    });
    owner = machine;
    return machine;
  };

  try {
    const first = make();
    const table = globalThis.__lucyStates;
    if (!table || typeof table !== 'object') return undefined;
    const states = Object.keys(table);
    const finals = new Set();
    const edges = new Map();
    const add = (from, to, label, guarded) => {
      if (!states.includes(to)) return;
      const key = `${from}\n${to}\n${label}`;
      const edge = edges.get(key);
      if (edge) edge.guarded &&= guarded;
      else edges.set(key, { from, to, label, guarded });
    };
    // What a state starts as it's entered (its timers, its invokes), with
    // the machine they belong to, kept from the first time it's entered.
    const pending = new Map();
    const entered = (state, since, sincePromises) => {
      if (!pending.has(state)) {
        pending.set(state, {
          timers: timers.slice(since).filter((timer) => timer.machine === owner),
          promises: promises.slice(sincePromises),
        });
      }
    };

    let mark = timers.length;
    let markPromises = promises.length;
    owner = first;
    first.start?.();
    const initial = first.state;
    if (first.done) finals.add(initial);
    entered(initial, mark, markPromises);

    let budget = 4000;
    for (const state of states) {
      for (const event of Object.keys(table[state] ?? {})) {
        const results = [];
        for (const says of [true, false]) {
          if (--budget < 0) break;
          guardSays = says;
          let machine;
          try {
            machine = make();
            machine.start?.();
            machine.state = state;
            if ('done' in machine) machine.done = false;
            owner = machine;
            mark = timers.length;
            markPromises = promises.length;
            machine.send({ type: event });
          } catch {
            continue;
          }
          results.push(machine.state);
          if (machine.done) finals.add(machine.state);
          if (machine.state !== state) entered(machine.state, mark, markPromises);
          else if (timers.length > mark) entered(state, mark, markPromises);
        }
        guardSays = true;
        const [yes, no] = results;
        if (yes !== undefined) add(state, yes, event, no !== undefined && no !== yes);
        // A guard that says no and leaves the machine where it was isn't a
        // transition; one that sends it elsewhere is.
        if (no !== undefined && no !== yes && no !== state) add(state, no, event, true);
      }
    }

    // Fire what each state started, on the machine that started it, and see
    // where that goes. What those start is fired in turn.
    const fired = new Set();
    for (let round = 0; round < 4; round++) {
      for (const [state, started] of [...pending]) {
        if (fired.has(state)) continue;
        fired.add(state);
        const fire = (machine, fn, label, arg) => {
          if (--budget < 0 || !machine) return;
          for (const says of [true, false]) {
            guardSays = says;
            machine.state = state;
            if ('done' in machine) machine.done = false;
            owner = machine;
            const since = timers.length;
            const sincePromises = promises.length;
            try {
              fn(arg);
            } catch {
              continue;
            }
            if (machine.state !== state || since < timers.length) {
              add(state, machine.state, label, !says);
              if (machine.done) finals.add(machine.state);
              entered(machine.state, since, sincePromises);
              break;
            }
          }
          guardSays = true;
        };
        for (const timer of started.timers) {
          const label = timer.kind === 'frame' ? 'frame' : timer.ms >= 0 ? `after ${seconds(timer.ms)}` : 'delay';
          fire(timer.machine, timer.fn, label);
        }
        for (const promise of started.promises) {
          if (typeof promise.done === 'function') fire(promise.machine, promise.done, 'done', undefined);
          if (typeof promise.failed === 'function') fire(promise.machine, promise.failed, 'error', new Error('stand-in'));
        }
      }
    }

    return { states, initial, finals: [...finals], edges: [...edges.values()] };
  } finally {
    Object.assign(globalThis, real);
    quiet = false;
    guardSays = true;
  }
}

const seconds = (ms) => (ms % 1000 === 0 ? `${ms / 1000}s` : `${ms}ms`);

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
