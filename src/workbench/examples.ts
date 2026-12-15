// The playground's examples. Each is a folder in ./examples: the machine
// (machine.lucy) and what its host supplies (host.js: the functions its
// `use` imports and :symbols name, and the context it starts with).
import type { Source } from './codec.ts';

export interface Example extends Source {
  id: string;
  title: string;
  // What to try, in a line.
  hint: string;
}

const files = import.meta.glob<string>('./examples/*/*', { query: '?raw', import: 'default', eager: true });
const file = (id: string, name: string) => files[`./examples/${id}/${name}`] ?? '';

const list: Omit<Example, 'lucy' | 'host'>[] = [
  { id: 'toggle', title: 'Toggle', hint: 'Two states and one event. Send toggle.' },
  { id: 'submit', title: 'A guarded submit', hint: 'A guard and an action on one line. Send submit with and without data.' },
  { id: 'counter', title: 'Counter, with a view', hint: 'Click the button: each add is an assign and one text node written.' },
  { id: 'light', title: 'Traffic light', hint: 'A machine nested in a state. Watch the state path.' },
  { id: 'kettle', title: 'Kettle', hint: 'Entry actions and delays. Send boil and wait.' },
  { id: 'todos', title: 'Todos, as actors', hint: 'Each todo is a spawned machine in a list, with a view of its own.' },
  { id: 'timer', title: 'Timer', hint: 'An invoked machine with an input and a symbol. Send start with a number.' },
  { id: 'session', title: 'Typed events', hint: 'Declared events, with types for their data. Open the .d.ts.' },
];

export const examples: Example[] = list.map((example) => ({
  ...example,
  lucy: file(example.id, 'machine.lucy'),
  host: file(example.id, 'host.js'),
}));

export const exampleById = (id: string) => examples.find((example) => example.id === id);
