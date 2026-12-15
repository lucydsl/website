import { increment } from './count.js';

// Markup, parsed once into a fragment for the machines to clone.
function template(html) {
  const element = document.createElement('template');
  element.innerHTML = html;
  return element.content;
}

let counterView;

export function createCounter({ context = {} } = {}) {
  counterView ??= template('<button class="counter">Clicked <!> times</button>');
  const dom = counterView.cloneNode(true);
  const nodes = [...dom.childNodes];
  const button = dom.firstChild;
  const countMarker = button.firstChild.nextSibling;
  button.addEventListener('click', data => machine.send({ type: 'add', data }));
  const countText = document.createTextNode(context.count ?? '');
  countMarker.replaceWith(countText);

  const listeners = new Set();
  let busy = false;
  const queue = [];
  const states = {
    counting: {
      add(event) {
        machine.context = { ...machine.context, count: increment(machine.context, event) };
        countText.data = machine.context.count ?? '';
      }
    }
  };
  function notify() {
    for(const listener of listeners) {
      listener(machine);
    }
  }
  const machine = {
    state: 'counting',
    context,
    dom,
    nodes,
    send(event) {
      if(typeof event === 'string') {
        event = { type: event };
      }
      if(busy) {
        queue.push(event);
        return;
      }
      busy = true;
      try {
        do {
          const handler = states[machine.state][event.type];
          if(handler) {
            handler(event);
            notify();
          }
        } while((event = queue.shift()));
      } finally {
        queue.length = 0;
        busy = false;
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    start() {
      notify();
      return machine;
    },
    stop() {
      queue.length = 0;
      listeners.clear();
    }
  };
  return machine;
}
