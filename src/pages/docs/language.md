---
layout: ../../layouts/Language.astro
title: Language Guide
lede: The elements of Lucy’s syntax, with examples of how to build machines.
sections:
  - References:
    - Variables
    - Symbols
    - Values
  - Machine
  - State:
    - Initial state
    - Final state
    - Nested state
  - Transitions:
    - Event
    - Immediate
    - Delay
    - Special events
  - Actions:
    - Assign
  - Guards:
    - Keys and paths
  - Invoke
  - Actors:
    - Spawning
    - Inputs
    - Symbols for a spawned machine
    - Sending messages to actors
    - Sending messages to the parent
    - Sending data
    - Lists of machines
    - Emptying and trimming a list
    - A list from an array
  - Typed events:
    - Declaring events
    - Event types
    - Checks
    - In TypeScript
  - Views
---

## References

In Lucy there are a few ways to reference other things in a Lucy programs.

An __identifier__ is any sort of named item that can be referenced elsewhere. Lucy has the `use` statement for importing other machine, guards and actions.

Some examples of identifiers:

* A use reference: `use './util' { log }`
* A named machine `machine one {}`

Additionally there are a couple of special types of references in Lucy programs.

### Variables

An [action](docs/language/#actions) or a [guard](docs/language/#guards) can be given a name, in which case they are an immutable __variable__.

```lucy
use './util' { log }

action logTransition = log
```

### Symbols

__Symbols__ are an important part of Lucy programs, they allow you to refer to an item that will be passed in when a machine is created. For example:

```lucy
state idle {
  pay => guard(:hasFunds) => purchase
}

state purchase {}
```

```host
// Send pay with an amount: the guard lets 10 or more through.
export const hasFunds = (context, event) => Number(event.data) >= 10;
```

Here `:hasFunds` refers to a function that is passed in on the JavaScript side, when the machine is created. A `symbol` can be used anywhere a normal reference can be used.

```js
import createMachine from './register.js';

const machine = createMachine({
  context: {
    funds: 10
  },
  guards: {
    hasFunds: (context) => context.funds > 20
  }
});
```

Each kind of symbol goes in its own option: `actions`, `guards`, `assigns` (the values for [assign](docs/language/#assign)), `delays`, and `services` (what [invoke](docs/language/#invoke) and [spawn](docs/language/#spawning) call). Each function is called with `(context, event)`, and, in a machine whose view names elements with [`ref:`](docs/views/#elements-for-your-code), with its refs third. A machine only reads the options it uses.

### Values

Lucy names values; it never computes them. Wherever a value goes (the second argument of an [assign](docs/language/#assign), a line of a spawn's [inputs](docs/language/#inputs), the [data of a send](docs/language/#sending-data), a [view](docs/views/)), it is one of:

* A __literal__: a string, `'text'` or `"text"`, with JavaScript's `\n`, `\t`, `\\`, `\'` and `\"` escapes; a number, `0`, `-1` or `2.5`; `true`, `false` or `null`.
* A __path__: `event.data`, the data of the event being handled, or `context.name`, a key of the context, or deeper, `event.data.user.name`. A name after the first may not be there, and then the value is `undefined`.
* `self`, the machine, or `parent`, its parent.
* `item`, in a [list made from an array](docs/language/#a-list-from-an-array).
* A function, from `use` or a [symbol](docs/language/#symbols) in `assigns`, which is called with the context and the event and returns the value.

```lucy
state idle {
  start => assign(status, 'running') => assign(tries, 0) => running
}

state running {
  login => assign(name, event.data.user.name) => assign(done, true)
  logout => assign(name, null) => idle
}
```

Nothing else computes: arithmetic, comparisons, `&&` and `||`, `?:` and `??`, template strings and calls with arguments are errors that say so. Write a function that does the work, import it with `use` or pass it as a symbol, and use it by name. The one operator is `!`, on a key or a path in a [guard](docs/language/#keys-and-paths) or a view.

## Machine

In Lucy a __machine__ can be defined 2 different ways. 

### Named machines

The first way to define a machine is by using the `machine` keyword followed by a name.

```lucy
machine toggleMachine {
  state on {
    toggle => off
  }

  state off {
    toggle => on
  }
}
```

This compiles to a JavaScript module that exports a function to create the machine, named `create` followed by the machine's name. The output is plain JavaScript, with no runtime library:

__out.js__

```js
export function createToggleMachine({ context = {} } = {}) {
  const listeners = new Set();
  const states = {
    on: {
      toggle() {
        machine.state = 'off';
      }
    },
    off: {
      toggle() {
        machine.state = 'on';
      }
    }
  };
  function notify() {
    for(const listener of listeners) {
      listener(machine);
    }
  }
  const machine = {
    state: 'on',
    context,
    send(event) {
      if(typeof event === 'string') {
        event = { type: event };
      }
      const handler = states[machine.state][event.type];
      if(handler) {
        handler(event);
        notify();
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
      listeners.clear();
    }
  };
  return machine;
}
```

The biggest benefit to naming a machine is when you want to have multiple machines in the same Lucy module. Each will be exported, but you can also use them internally like so:

```lucy
machine walk {
  initial state walk {
    delay(10s) => stop
  }

  final state stop {}
}

machine stoplight {
  state red {
    invoke(walk) {
      done => green
    }
  }

  state green {}
}
```

### Implicit machines

A Lucy file can have top-level states, in which case there is an implicit machine. The `machine` keyword is not needed in this case, and a single machine is exported as the module's default export, a function named `createMachine`.

```lucy
state idle {}
```

__out.js__ (the first line)

```js
export default function createMachine({ context = {} } = {}) {
```

### Using a machine

Each factory takes an optional object of options, `{ context, actions, guards, assigns, delays, services }` (and `parent`, for a machine that [sends to its parent](docs/language/#sending-messages-to-the-parent)), and returns a machine:

```js
import { createToggleMachine } from './toggle.js';

const machine = createToggleMachine({ context: { clicks: 0 } });

machine.subscribe(m => console.log(m.state, m.context));
machine.start();         // on { clicks: 0 }
machine.send('toggle');  // off { clicks: 0 }
machine.stop();
```

* `state` is the name of the current state, or a dotted path such as `'red.walk'` inside a [nested state](docs/language/#nested-state).
* `context` is the machine's data, a plain object. It starts as the `context` option (or `{}`), and each [assign](docs/language/#assign) replaces it with a new object.
* `send(event)` takes an event's type, or an object like `{ type: 'set', data: 5 }`, and runs the transition at once. An event the current state doesn't handle is ignored.
* A machine handles one event at a time. If something sends it an event while it is in the middle of a transition (an action, a listener, or an [actor](docs/language/#actors) it sent to), that event waits until the transition is over and the listeners have been told, and is handled then, before the first `send` returns. If a transition throws, the events still waiting are dropped.
* `subscribe(listener)` calls the listener with the machine after each change. It returns a function that unsubscribes.
* `start()` enters the initial state (running its entry actions, delays and invokes) and returns the machine.
* `stop()` clears timers, drops pending invokes, stops child machines and removes the listeners.
* `done` is there when the machine has [final states](docs/language/#final-state), and becomes `true` when one is entered.

The `.js` file comes from compiling the `.lucy` file with `lucyc` (`lucyc --out-file toggle.js toggle.lucy`) or from JavaScript; see the [install page](install/).

## State

A __state block__ allows us to describe events and transitions from one state to another. A simple state block looks like:

```lucy
state idle {
  click => next
}

state next {}
```

In the above `idle` is the name of the state, `click` is an event that occurs within the state, and `next` is another state that is transitioned into when the click event occurs.

### Initial state

The `initial` state is the state that the machine is first in when the machine starts. Machines *are not* required to have an initial state; without one, the machine starts in the first state. You can mark a state as initial using the `initial` modifier:

```lucy
initial state idle {}
```

### Final state

A final state is a state which cannot be transitioned out of. When the machine enters one, its `done` property becomes `true`. A machine that [invokes](docs/language/#invoke) this one gets a `done` event at that point.

```lucy
initial state loading {
  error => broken
}

final state broken {

}
```

A final state can still have `@entry` actions, but any transitions in it are never taken, and the compiler warns about them.

### Nested state

You can define nested states by defining a new machine inside any given state.

```lucy
machine light {
  initial state green {
    timer => yellow
  }

  state yellow {
    timer => red
  }

  state red {
    timer => green

    machine pedestrian {
      initial state walk {
        countdown => wait
      }

      state wait {
        countdown => stop
      }

      final state stop {}
    }
  }
}
```

When the light enters `red`, it also enters the nested machine's initial state, so its `state` is `'red.walk'`, then `'red.wait'` and `'red.stop'`. Events that `red` handles still work in its nested states: `timer` moves from any of them back to `green`.

A transition can target a nested state with the same dotted path:

```lucy
initial state idle {
  fetch => fetching

  machine idling {
    initial state noError {}

    state errored {}
  }
}

state fetching {
  reportError => idle.errored
}
```

A path can be as deep as the states are, `idle.errored.retrying`.

A transition to one of the state's own children doesn't leave the state. Below, `live` handles `show` and `edit`, and their targets are inside it, so `live` stays: its `@exit` and `@entry` don't run, and its timers and invoke carry on. Only the state active inside `live` is left, then the target is entered:

```lucy
use './host.js' { connect, disconnect }

machine page {
  initial state live {
    @entry => action(connect)
    @exit => action(disconnect)
    show => live.viewing
    edit => live.viewing.editing
    reload => live

    machine panel {
      initial state loading {}

      state viewing {
        machine mode {
          initial state reading {}
          state editing {}
        }
      }
    }
  }
}
```

```host
export const connect = () => console.log('connect');
export const disconnect = () => console.log('disconnect');
```

`connect` runs once, as the page starts, however often `show` and `edit` are sent. A target written from a child of `live` (`live.viewing` from `live.loading`) likewise stays in `live`, the nearest state that holds both. A transition to the state itself, or to a state it's inside, does leave it and enter it again: `reload` runs `disconnect`, then `connect`, and starts `live` over in `loading`.

A transition in a nested machine can also target a state outside it. The target is looked for among the state's siblings first, then its parent's, and so on out to the top level, and the nearest one with the name wins. The transition leaves every state on the way out, running their `@exit` actions from the inside out, then enters the target:

```lucy
initial state closed {
  open => editing
}

state editing {
  @exit => action(:hideDialog)

  machine step {
    initial state confirming {
      confirm => closed
    }
  }
}
```

`confirm` leaves `confirming`, then `editing`, which hides the dialog, and enters `closed`. A target that can't be found anywhere is an error, at its line.

## Transitions

Moving from one [state](docs/language/#state) to another is called a __transition__. A transition can occur for a number of reasons, illuminated below. Most commonly however, a transition occurs because of an __event__, such as a user clicking a button.

A transition can also have [guards](docs/language/#guards) and [actions](docs/language/#actions). When it's taken, the guards are checked first, and if any of them fails nothing happens. Otherwise the current state's `@exit` actions run, then the transition's actions in the order they're written, and then the new state is entered and its `@entry` actions run.

### Event

An event occurs based on some action that takes place outside of the state machine. Often these are user-driven actions, like typing into a text input. In Lucy an event is represented by a given name, with an arrow `=>` pointing to what should occur given that event.

```lucy
state idle {
  click => loadingUser
}

state loadingUser {
  // ...
}
```

#### on(event)

Using `click =>` is how you will almost always define transitions in Lucy. It's worth noting that it's a shorthand for the following syntax:

```lucy
state idle {
  on(click) => loadingUser
}

state loadingUser {}
```

This can *rarely* be useful. For example, `delay` is a keyword in Lucy so this will result in a compilation error:

```lucy
state idle {
  delay => loadingUser
}
```

However if you use the on() function you can have events named delay:

```lucy
state idle {
  on(delay) => loadingUser
}

state loadingUser {}
```

### Immediate

An __immediate__ transition is one that occurs immediately upon entering a state. Immediate transitions are useful to perform some side-effect in a temporary state before moving to another state.

In Lucy an immediate is specified by using the `=>` token *without* an event name, like so:

```lucy
action setUser = assign(user, :addUserToContext)

state loading {
  complete => assignData
}

state assignData {
  => setUser => loaded
}

state loaded {}
```

### Delay

A delay transitions out of state after a given timeframe.

```lucy
initial state loading {
  delay(2s) => idle
}

state idle {
  click => done
}

final state done {}
```

Delays can be specified using either:

* __Integer__: Any integer is interpreted as milliseconds:

  ```lucy
  initial state loading {
    delay(200) => idle
  }

  state idle {}
  ```

  Above the `loading` state transitions to `idle` after 200 milliseconds.

* __Timeframe__: A timeframe is an integer followed by a suffix of either:
  * __ms__: Milliseconds
  * __s__: Seconds
  * __m__: Minutes

  ```lucy
  initial state wait {
    delay(2s) => start
  }

  state start {}
  ```

  Above the `wait` state transitions to `start` after a delay of __2 seconds__.


* __Function__: a function imported from JavaScript or provided via a symbol (in the `delays` option) can be used to specify a dynamic delay. This is useful when the context of the state machine is needed to determine the length of the delay. The function is called with `(context, event)` and must return a number of milliseconds.

  ```lucy
  state green {
    delay(:lightDelay) => yellow
  }

  state yellow {
    delay(:yellowLightDelay) => red
  }

  final state red {}
  ```

### Special events

Additionally Lucy has the concept of 2 special events, `@entry` and `@exit`. The `@` symbol denotes a builtin event type, similar in concept of local variables in Ruby.

#### @entry

The `@entry` event occurs when first entering a state. It provides a way to perform [actions](docs/language/#actions) without exiting the state.

```lucy
state first {
  click => second
}

state second {
  @entry => action(:log)

  // We remain in the `second` state
}
```

#### @exit

The `@exit` event occurs when exiting a state. It provides a way to perform [actions](docs/language/#actions) without needing an intermediate state.

```lucy
state first {
  click => second
  @exit => action(:log)
}

final state second {}
```

## Actions

An __action__ is a way to perform a side-effect either during a transition or during entry/exit of a state. Actions can be used to (among other things):

* Do logging.
* Add a value to the machine's data using `assign`.
* Spawn new actor machines.
* Send messages to actors.

Actions can be named at the top level of a machine using the `action` keyword. You can also use `action` as a function inside of a transition or entry/exit.

### Named actions

Name actions start with keyword `action`, then a name for the action, followed by an equal sign and a reference (such as a symbol).

Named actions are useful when you think you might want to reuse the action, or to give the action a more descriptive name.

```lucy
action logTransition = :log

state ping {
  ping => logTransition => pong
}

state pong {
  ping => ping
}
```

### Inline actions

Inline actions are used by calling the `action` keyword as a function, followed by the reference.

```lucy
state ping {
  ping => action(:log) => pong
}

state pong {
  ping => ping
}
```

### Assign

An __assign__ is a special kind of action that assigns a *value* to a property of the machine's data, its __context__. The context is a plain object, `machine.context`; an assign doesn't change it in place but replaces it with a new object that has the new value.

#### Named actions

Since an assign is a form of an action, you can create a named action for the assign using the `action` assignment form:

```lucy
action addLoadedUser = assign(user, :pluckUser)

state idle {
  enter => addLoadedUser => loaded
}

state loaded {}
```

Here we are assigning the __user__ property to the machine's data. `pluckUser` is being used as a reducer, passed in the `assigns` option. It is called with the context and the event coming from `enter`, which might contain data such as a list of users, and returns something that is assigned to `user`.

```js
const machine = createMachine({
  assigns: {
    pluckUser: (context, event) => event.data.users[0]
  }
});
```

With only a property name, `assign(user)` assigns the event's `data`. The value can also be any of the other [values](docs/language/#values): `assign(status, 'loaded')`, `assign(user, event.data.users)`, `assign(user, null)`.

#### Inline assigns

Like normal actions, an `assign` can also be used inline in a transition. You can use it this way to avoid having to name an action.

```lucy
state idle {
  enter => assign(user, :pluckUser) => loaded
}

state loaded {}
```

## Guards

A __guard__ is used to interrupt a transition, giving you a chance to dynamically decide if the transition should occur or be rejected.

Like with actions, you can either created named guards, or use guards inline during an event.

### Named guards

A named guard is created using the `guard` keyword, followed by a reference that will be called to determine if the transition should proceed.

```lucy
guard isValidCard = :validCreditCard

state idle {
  enter => isValidCard => purchasing
}

state purchasing {}
```

```host
// Send enter with a card number: 16 digits gets through.
export const validCreditCard = (context, event) => /^\d{16}$/.test(String(event.data ?? '').replace(/\s/g, ''));
```

### Inline guards

A guard can also be called like a function, inline inside of the transition. The argument is the reference used to dynamically determine if the transition should proceed.

```lucy
state idle {
  enter => guard(:validCreditCard) => purchasing
}

state purchasing {}
```

```host
// Send enter with a card number: 16 digits gets through.
export const validCreditCard = (context, event) => /^\d{16}$/.test(String(event.data ?? '').replace(/\s/g, ''));
```

### Keys and paths

A guard can also test a key of the context, or a path, instead of calling a function. The transition goes ahead when the value is truthy. `!` before the key or path turns it around:

```lucy
state idle {
  submit => guard(!busy) => guard(event.data.valid) => assign(busy, true) => sending
}

state sending {
  done => assign(busy, false) => idle
}
```

`guard(busy)` is `guard(context.busy)` when no function from `use`, named guard or named action is called `busy`. `!` goes on a key or a path, not on a function: name the opposite in your code instead. Guards in a row must all pass, so two guards are the "and" of both.

### States

`is(state)` tests the state the machine is in, and `is(key, state)` the state of a machine kept in a key (see [Spawning](language/#spawning)). `!` turns either around:

```lucy
machine light {
  initial state off {
    flip => on
  }

  state on {
    flip => off
  }
}

machine room {
  initial state open {
    @entry => assign(lamp, spawn(light))
    flip => send(lamp, flip)
    read => guard(is(lamp, on)) => reading
    read => guard(!is(lamp, on)) => send(lamp, flip) => reading
  }

  state reading {
    close => open
  }
}
```

`read` turns the lamp on first when it's off. Send `flip` before `read`, and the room reads by the light that's already on.

A nested state is its dotted path, `is(live.compiling)`, and a state with states inside it passes in any of them. The key must be one some `assign(key, spawn(...))` fills: not a list, and not `context.key`. A key that holds nothing doesn't pass. A state that doesn't exist is an error, for the machine's own states and for a machine from the same file. A [view](views/#showing-a-state) can show a state the same way.

## Invoke

The keyword `invoke` is used to call external code and wait until it is complete. This could be a function that returns a [Promise](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise), or a Machine. The invoke starts when the state is entered and is dropped if the state is left first. For a promise, the `done` event is sent with the resolved value as its `data`, and the `error` event if it rejects. If it is a machine, the `done` event will be sent when the machine reaches its [final state](docs/language/#final-state).

Invoking promises:

__utils.js__

```js
export function getUsers(context, event) {
  return fetch('/users').then(res => res.json());
}
```

__machine.lucy__

```lucy
use './utils.js' { getUsers }

initial state loading {
  invoke(getUsers) {
    done => assign(users) => loaded
    error => failed
  }
}

state loaded {}

state failed {}
```

```host
// In place of fetch('/users'): two users, after a second.
export const getUsers = () =>
  new Promise((resolve) => setTimeout(() => resolve([{ name: 'Ada' }, { name: 'Grace' }]), 1000));
```

The function can also be a symbol, `invoke(:getUsers)`, passed in the `services` option.

Invoking other machines:

```lucy
machine light {
  initial state green {
    delay(30s) => yellow
  }

  state yellow {
    delay(10s) => red
  }

  final state red {}
}

machine main {
  state idle {
    invoke(light) {
      done => idle
    }
  }
}
```

An invoked machine is a [spawned](docs/language/#spawning) machine that lives as long as the state does: it is created and started when the state is entered, and stopped when the state is left. So it is given what a spawned machine is, written the same way, in the invoke's block beside its transitions: its [inputs](docs/language/#inputs) and its [symbols](docs/language/#symbols-for-a-spawned-machine).

```lucy
machine countdown {
  input seconds

  initial state ticking {
    delay(1s) => guard(:more) => send(parent, tick, context.seconds) => ticking
    delay(10s) => finished
  }

  final state finished {}
}

machine timer {
  state idle {
    start => running
  }

  state running {
    invoke(countdown) {
      seconds = event.data
      :more = :keepGoing
      done => idle
    }
    tick => assign(remaining)
    cancel => idle
  }
}
```

The inputs are worked out as the state is entered, so `event.data` is the data of the `start` event. What the countdown [sends its parent](docs/language/#sending-messages-to-the-parent), here `tick`, the state handles as its own events. Only `done` goes in the block, since it is about this invoke.

An invoked function takes no inputs or symbols: it is called with the context and the event, as above.

## Actors

Actors allow you to create new machines and keep a reference to them within your own machine, through an [assign reference](docs/language/#assign). You can send messages to the new machine, and they can send messages back to you.

Spawning a machine is a little like using [invoke](docs/language/#invoke) on a machine. Unlike with __invoke__, a spawned machine does not block your current machine from transitioning.

### Spawning

To create an actor within your machine, use the __spawn__ function call. Spawn *can only* be used within an assign expression. This is how you save a reference to the spawned machine.

```lucy
machine todoItem {
  state idle {}
}

machine app {
  state idle {
    new => assign(todo, spawn(todoItem))
  }
}
```

The spawned machine is created by calling its factory and started, and the reference is saved to the context. A spawned machine is given what it needs where it is spawned: its [inputs](docs/language/#inputs), and its [symbols](docs/language/#symbols-for-a-spawned-machine). Spawned machines are stopped when their parent is, and spawning into a reference that already holds a machine stops that machine first. To keep more than one, see [lists of machines](docs/language/#lists-of-machines).

### Stopping an actor

__stop__ stops the machine a reference holds and sets the reference to `null`, so nothing holds a stopped machine:

```lucy
machine runner {
  initial state running {}
}

machine console {
  initial state idle {
    run => assign(link, spawn(runner)) => running
  }

  state running {
    exit => stop(link) => idle
  }
}
```

* The reference has to be one the machine spawns into, with `assign(name, spawn(...))`. A reference that holds nothing is only set to `null`.
* `stop` of a [list](docs/language/#lists-of-machines) is an error that points at `remove` and `clear`, and so is `stop` of a reference nothing spawns into, of `context.link` (write `stop(link)`, as for `send`), and of `self`, `parent` or a path.
* A view that shows the machine, `{link}`, takes its view out, and one that shows the reference through a path, `{link.state}`, is updated, as after an assign.
* `stop` is a keyword only where it's called, `stop(...)`, so a state called `stop` can still be a target, as in the [stoplight](docs/language/#named-machines), and an event can be called `stop`.

### Inputs

A machine can say what it has to be given when it's created, with `input`. The machine that spawns it gives those in a block after the __spawn__, one `name = value` to a line.

```lucy
use './types' { Storage }

machine todoItem {
  input title(string)
  input storage(Storage)

  state idle {
    rename => assign(title)
  }
}

machine app {
  state idle {
    new => assign(todo, spawn(todoItem) {
      title = event.data
      storage = context.storage
    })
  }
}
```

An input is a key of the machine's [context](docs/language/#assign): the todo starts with `title` and `storage` in its context, and can assign to them like any other key. As with an [event](docs/language/#declaring-events), the type in parentheses is optional and is a single name, one TypeScript knows or one imported with `use`. Inputs are declared in a [named machine](docs/language/#named-machines), not in a machine nested in a state.

A value is any of the [values](docs/language/#values), named, never computed:

* A literal: `'Milk'`, `3`, `true`, `null`.
* A path: `event.data`, the data of the event being handled, `context.name`, a key of the spawning machine's context, or deeper, `event.data.todo.title`.
* `self`, the spawning machine, so that the new machine can [send](docs/language/#sending-messages-to-actors) to it.
* `parent`, the spawning machine's own parent.
* A function, from `use` or a [symbol](docs/language/#symbols) in `assigns`, which is called with the context and the event and returns the value.

```lucy
use './util.js' { makeId }

machine app {
  state idle {
    new => assign(todo, spawn(todoItem) {
      id = makeId
      title = :titleFor
      priority = 'normal'
      list = self
    })
  }
}
```

An input can have a default, a literal, which it has when whoever creates the machine doesn't give it:

```lucy
machine timer {
  input label(string) = 'Untitled'
  input seconds = 60

  initial state idle {}
}

machine page {
  state ready {
    add => assign(timer, spawn(timer))
    named => assign(timer, spawn(timer) { label = event.data })
  }
}
```

A spawn can leave out an input with a default. In TypeScript it is optional (`label?: string`), typed from its literal when it has no type of its own, and a machine whose inputs all have defaults can be created without a `context`.

A function given to __spawn__, from `use` or as a symbol in `services`, is called with `{ context, parent }`, where `context` holds the inputs. When you create a machine that has inputs yourself, pass them as its `context`:

```js
import { createTodoItem } from './todo.js';

const todo = createTodoItem({
  context: { title: 'Milk', storage }
}).start();
```

The compiler warns about a __spawn__, or an [invoke](docs/language/#invoke), of a machine in the same file that leaves out one of its inputs without a default or gives one it doesn't declare. A machine that declares no inputs isn't checked. In TypeScript, the inputs are a type, `TodoItemInput`, and `createTodoItem` has to be given a context that holds them.

### Symbols for a spawned machine

A machine's [symbols](docs/language/#symbols) are functions it is given when it's created. A machine that another machine spawns is given them in the spawn's block too, on lines that start with the symbol:

```lucy
use './util.js' { log }

machine todoItem {
  input title

  state idle {
    delete => guard(:canDelete) => action(:log) => deleted
  }
  final state deleted {}
}

machine app {
  state idle {
    new => assign(todo, spawn(todoItem) {
      title = event.data
      :canDelete = :canDeleteTodo
      :log = log
    })
  }
}
```

On the right is a function the app has: one from `use`, like `log`, or one of its own symbols, like `:canDeleteTodo`. Here `:canDeleteTodo` is a symbol of the app only so that it can hand it on, and whoever creates the app passes it in as a guard, because a guard is what the todo uses it as.

The two kinds of line are different things:

* `title = event.data` is data. The value is worked out when the machine is spawned, and it goes into the new machine's context.
* `:log = log` is code. The function is handed over as it is, without being called, and is never part of the context. The todo calls it later, with its own context and events.

The compiler warns about a __spawn__ of a machine in the same file that leaves out a symbol the machine uses, or gives one it doesn't use. Symbols can only be given to a machine in the same file: for a function from `use` or a symbol in `services`, the compiler can't see what the machine uses them for, and warns. An [invoke](docs/language/#invoke) of a machine gives it symbols the same way.

### Sending messages to actors

Once you've spawned a machine you can send messages to it using the __send__ action. The first argument is the referenced actor, the second is an event to send.

```lucy
use './api.js' { deleteTodo }

machine todoItem {
  state idle {
    delete => deleting
  }
  state deleting {
    invoke(deleteTodo) {
      done => deleted
    }
  }
  final state deleted {}
}

machine app {
  state idle {
    new => assign(todo, spawn(todoItem))
    delete => send(todo, delete)
  }
}
```

```host
// In place of the server: the delete takes half a second.
export const deleteTodo = () => new Promise((resolve) => setTimeout(resolve, 500));
```

Here during the `delete` event of our app we use the send action to tell our referenced `todo` actor to receive the `delete` event.

The first argument is the key that holds the machine, `send(todo, delete)`. `send(context.todo, delete)` is an error that says so, to keep one way of writing it, and a machine named by any other path, such as `event.data`, can't be sent to.

### Sending messages to the parent

Likewise, an actor can send messages back to their parent using the special `parent` keyword with `send`:

```lucy
use './api.js' { deleteTodo }

machine todoItem {
  state idle {
    delete => deleting
  }
  state deleting {
    invoke(deleteTodo) {
      done => deleted
    }
  }
  final state deleted {
    @entry => send(parent, deletedTodo)
  }
}

machine app {
  state idle {
    new => assign(todo, spawn(todoItem))
    delete => send(todo, delete)
    deletedTodo => action(:updateUI)
  }
}
```

```host
// In place of the server: the delete takes half a second.
export const deleteTodo = () => new Promise((resolve) => setTimeout(resolve, 500));

export const updateUI = () => console.log('The todo is gone: update the page.');
```

The parent is whatever created the machine: the machine that spawned or [invoked](docs/language/#invoke) it. The parent handles the event like any other, after the transition it is in. Here `app` sends `delete` to the todo, and gets `deletedTodo` once the todo has been deleted.

`parent` is always the machine's creator, so it can't also be the name of one of your own references.

A machine doesn't need to know what its parent is, only that it accepts these events, so any machine with a `deletedTodo` transition can spawn a `todoItem`. So can your own code: a machine that sends to its parent takes a `parent` option, which is anything with a `send` method. Without one, `send(parent, ...)` does nothing, and the machine runs on its own.

```js
import { createTodoItem } from './todo.js';

const todo = createTodoItem({
  parent: { send: event => console.log(event.type) }
}).start();
```

A function you give to __spawn__, from `use` or as a [symbol](docs/language/#symbols) in `services`, is called with `{ parent }` and returns the machine to start.

```lucy
machine app {
  state idle {
    new => assign(todo, spawn(:todoItem))
  }
}
```

```host
// The app's services.todoItem: a function that returns the machine to
// start. Here a stand-in todo that says what it's sent.
export const todoItem = ({ parent }) => ({
  state: 'idle',
  context: {},
  start() {
    console.log('A todo started.');
    return this;
  },
  send(event) {
    console.log(`The todo got ${event.type ?? event}.`);
  },
  stop() {},
  subscribe: () => () => {},
});
```

```js
import { createApp, createTodoItem } from './app.js';

const app = createApp({
  services: {
    todoItem: ({ parent }) => createTodoItem({ parent })
  }
});
```

### Sending data

A __send__ passes on the data of the event being handled: in `delete => send(todo, delete)`, the todo's `delete` event has the same `data` as the app's.

To send something else, give __send__ a third argument. It is any of the [values](docs/language/#values): a literal, a path such as `event.data` or `context.name`, `self`, `parent`, or a function.

```lucy
machine todoItem {
  input id

  state idle {
    delete => deleted
    touch => send(parent, touchedTodo, context.id)
  }
  final state deleted {
    @entry => send(parent, deletedTodo, self)
  }
}

machine app {
  state idle {
    new => assign(todo, spawn(todoItem) { id = event.data })
    touchedTodo => assign(lastTouched)
    deletedTodo => assign(lastDeleted)
  }
}
```

`self` is how a parent learns which machine an event came from: here the `deletedTodo` event's data is the todo that was deleted.

### Lists of machines

An `assign` with a __spawn__ keeps one machine: spawning into the same reference again stops the one it held. To keep many, use __append__, which adds what a spawn makes to a list, and __remove__, which takes a machine out of one.

```lucy
machine todoItem {
  input title
  input list

  state idle {
    delete => deleted
  }
  final state deleted {
    @entry => send(list, deletedTodo, self)
  }
}

machine app {
  state idle {
    new => append(todos, spawn(todoItem) {
      title = event.data
      list = self
    })
    deletedTodo => remove(todos, event.data)
  }
}
```

Each `new` event adds a todo to `todos`, a list in the app's context, which doesn't have to be there beforehand. When a todo is deleted it [sends itself](docs/language/#sending-data) to the app, which removes it.

* `append(name, spawn(...))` takes any __spawn__, with or without [inputs](docs/language/#inputs).
* `remove(name, value)` stops the machine and takes it out of the list. The value is a path: `event.data`, `context.name`, or deeper. If the machine isn't in the list, nothing happens.
* The list is an ordinary array, replaced by a new one each time, as the context is. Your own code reads it from `machine.context.todos` and can send to the machines in it.
* Stopping the app stops every machine in the list. A machine that reaches a [final state](docs/language/#final-state) stays in the list until it is removed.
* `append`, `remove`, `clear` and `trim` are keywords where an action goes. An event can still be called any of them, but a state can't be and be the target of a transition.

The compiler warns about a reference that both an `assign` spawns into and an `append` adds to.

### Sending to a list

A __send__ to a reference that an `append` fills sends the event to every machine in the list, in order:

```lucy
machine cell {
  input id

  initial state idle {
    run => ran
  }

  state ran {
    reset => idle
  }
}

machine notebook {
  initial state ready {
    add => append(cells, spawn(cell) { id = event.data })
    runAll => send(cells, run)
    resetAll => send(cells, reset)
  }
}
```

* It's the same `send`: the compiler knows whether a reference holds one machine or a list.
* It goes over the list as it was when the `send` ran. A machine removed, or appended, while the event goes out is neither skipped nor sent it twice.
* The data is as for [one machine](docs/language/#sending-data): the data of the event being handled, or a third argument, `send(cells, run, self)`. A function given for it is called once, and each machine gets the same value.
* What the machines [send their parent](docs/language/#sending-messages-to-the-parent) meanwhile is queued, and handled after, in order, as a machine handles one event at a time.
* An empty list, or one nothing has appended to yet, is sent nothing.
* If the list's machine [declares its events](docs/language/#declaring-events), a `send` of one it doesn't declare is warned about, as for one machine.

### Emptying and trimming a list

__clear__ stops every machine in a list and leaves it empty. __trim__ keeps the newest machines, as many as it says, and stops the rest:

```lucy
machine entry {
  input text

  state shown {}
}

machine log {
  state ready {
    write => append(entries, spawn(entry) { text = event.data }) => trim(entries, 3)
    wipe => clear(entries)
  }
}
```

* `clear(name)` stops each machine in the list and makes it `[]`.
* `trim(name, count)` keeps the last `count`, the ones appended most recently. The count is a whole number above 0, written in the source.
* A list changes only through `append`, `remove`, `clear` and `trim`, which stop what they take out. An `assign` to a key that an `append` fills is an error, as are `clear` and `trim` of a key nothing appends to.

### A list from an array

__each__ makes a machine for each element of an array, in order, and goes in an __append__ where its spawn would. In the spawn's block, `item` is the element, and `item.name` a path from it:

```lucy
machine problem {
  input line
  input text

  state shown {}
}

machine report {
  state ready {
    checked => clear(problems) => append(problems, each(event.data, spawn(problem) {
      line = item.line
      text = item.message
    }))
  }
}
```

Each `checked` event replaces the list: `clear` stops the problems from the last one, and `append` adds a machine per element of the event's data.

* The source is a path, such as `event.data` or `context.items`, or a function, from `use` or a symbol in `assigns`, called with the context and the event. If it isn't there, nothing is added.
* `item` is only a name in the block of a spawn in an `each`. A function in the block is still called with the context and the event, not the element, so shape an array in your code first when its machines need more than its fields.
* Replacing a list is `clear`, then `append`. An `each` that runs again adds again.

## Typed events

A machine can say which events it takes, and the type of the data each one carries. The declarations are optional and change nothing in the compiled JavaScript: they let the compiler check the machine's events, and they give the machine's TypeScript declarations real event types.

### Declaring events

An event is declared with the `event` keyword, inside a [named machine](docs/language/#named-machines). An event that carries data has the type of that data in parentheses.

```lucy
use './types' { User }

machine session {
  event login(User)
  event rename(string)
  event logout

  initial state anonymous {
    login => guard(:allowed) => assign(user) => active
  }

  state active {
    rename => assign(name)
    logout => anonymous
  }
}
```

```host
// Send login with a user, such as {"id": 1, "name": "Ada"}: the guard
// wants an id.
export const allowed = (context, event) => Boolean(event.data?.id);
```

Here `login` carries a `User`, `rename` a string, and `logout` nothing. The type is that of the event's `data`:

```js
machine.send({ type: 'login', data: user });
machine.send({ type: 'rename', data: 'Wilbur' });
machine.send('logout');
```

Events belong to the machine they are declared in, along with the machines [nested](docs/language/#nested-state) in its states. They can't be declared at the top level of a file or in a nested machine. An event has one type, whichever state handles it: whoever sends an event doesn't know what state the machine is in. Transitions are written as before.

`event` is only a keyword where a declaration can go, so a state can still handle an event called `event`.

### Event types

A type is a single name. It can be:

* A name TypeScript already knows, such as `string`, `number`, `boolean` or `MouseEvent`.
* A name imported with `use`.

Lucy has no syntax for types beyond this. For anything else (an array, a union, an object) give the type a name in a TypeScript file and import it:

__types.ts__

```ts
export interface User {
  name: string;
}

export type Tags = string[];
```

A name used as an event's type is imported as a type only. The compiled JavaScript leaves it out of the `import`, so `./types` above never has to exist at run time.

### Checks

When a machine declares events, the compiler warns about:

* A transition on an event the machine doesn't declare, which is most often a misspelling.
* A declared event that none of its states handles.
* `assign(key)` on an event declared without data, which would assign `undefined`.

For any machine, it also warns about `send(child, event)` when `child` is [spawned](docs/language/#spawning) from a machine in the same file that declares its events, and `event` isn't one of them. Likewise for `send(parent, event)` in a machine that is spawned or invoked by a machine in the same file that declares its events. It also warns when a `send` [gives data](docs/language/#sending-data) to an event the spawned machine declares without any.

These are warnings, so the machine still compiles. A machine that declares no events is not checked.

### In TypeScript

The TypeScript declarations (the `.d.ts` that `lucyc` writes beside each module, and the types in a module compiled with `--ts`) describe a machine's events when it declares them. For the machine above:

__session.d.ts__ (in part)

```ts
import type { User } from './types';

export interface SessionEvents {
  login: { type: 'login'; data: User };
  rename: { type: 'rename'; data: string };
  logout: { type: 'logout' };
}
export type SessionEventName = keyof SessionEvents;
export type SessionEvent = SessionEvents[SessionEventName];
```

* `send` takes a `SessionEvent`, or the name alone for an event without data. `machine.send('login')` and `machine.send({ type: 'rename', data: 5 })` are type errors.
* A function passed in the options is typed with the events it is used on. The `allowed` guard above gets `SessionEvents['login']`, so its `event.data` is a `User`. One used in `@entry` or `@exit`, on a delay or in an invoke gets every event, including the ones the machine makes itself (`start`, `delay`, `done`, `error`).
* The `context` you pass has to be able to hold what `assign(key)` stores. Here `context.user` must accept a `User` and `context.name` a string, so `{ user: null as User | null, name: '' }` is fine and `{ user: null, name: '' }` is not.
* You can pass part of the context, or none of it, as the machine assigns the rest itself: `createSession({ context: {} })` type-checks, with each key then typed `any`, unless you give the context's type, after the side the code is on (`'dom'` for the browser, `'ssr'` for a [server](docs/views/#in-typescript)): `createSession<'dom', { user: User | null; name: string }>({ context: {} })`. [Inputs](docs/language/#inputs) without a default are always required.
* Every type parameter has a default, so a machine's type can be named on its own: `const sessions: SessionMachine[] = []`.
* Functions imported with `use` aren't checked against the events they run on. Type their event parameter by name: `(context, event: SessionEvents['login']) => ...`.

## Views

A named, top-level machine can have a view: HTML in a `view { }` block that shows keys of its context, and that the compiler keeps up to date with the exact DOM changes each transition makes. A state's `view(name) { }` is a part of it, shown while the machine is in the state.

```lucy
machine greeter {
  initial state idle {
    rename => assign(name)
  }

  view {
    <p>Hello, {name}!</p>
  }
}
```

* `{key}` shows a key as text, and `attr={key}` binds an attribute to one. A binding can also be a path, `{user.name}`, a key or a path with `!`, `hidden={!running}`, or a literal, `{'text'}`. A quoted attribute can have them in its text, `class="cell cell--{status}"`, so a `{` in one is always a binding: write `{'{'}` for a brace.
* `on:event={name}` sends the machine the event `name` on the DOM event `event`.
* `set:html={key}` makes a key's value an element's content, as HTML. It isn't escaped, so it's only for HTML your own code made and trusts, never for text from users.
* `ref:name` names an element, and every function the machine calls with `(context, event)` gets the machine's refs third: `refs.name` is the element, or `null` where it isn't shown.
* `{key}` on a [list of machines](docs/language/#lists-of-machines) shows their views, and `append`, `remove`, `clear`, `trim` and `each` change exactly those.
* `{key}` on a key that keeps one machine, `assign(key, spawn(x))`, shows its view, replaced in place when another machine is spawned into the key and taken out by `stop(key)`.
* `{part(name)}` is where a state's `view(name) { }` goes.

[Views](docs/views/) has the whole story: how each piece compiles, putting a view on the page, rendering on the server, and hydration.
