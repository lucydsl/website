---
layout: ../../layouts/Page.astro
title: Views
lede: A machine can show itself. Lucy compiles its view to the exact DOM operations each transition needs, decided before your code ever runs.
---

## A machine with a view

A view is HTML in a `view { }` block, showing keys of the machine's context:

```lucy
use './count.js' { increment }

machine counter {
  initial state counting {
    add => assign(count, increment)
    finish => done
  }

  final state done {
    view(status) {
      <p>All done.</p>
    }
  }

  view {
    <button on:click={add}>Clicked {count} times</button>
    {part(status)}
  }
}
```

```host
export const increment = ({ count }) => (count ?? 0) + 1;
export const context = { count: 0 };
```

Clicking the button sends the machine `add`. This is what the compiler writes for it:

```js
add(event) {
  machine.context = { ...machine.context, count: increment(machine.context, event) };
  countText.data = machine.context.count ?? '';
}
```

The assign, then one write to the one text node that shows `count`. Nothing is compared, nothing re-renders, and there is no library deciding what to update. Entering `done` is just as direct:

```js
function enterDone() {
  machine.state = 'done';
  machine.done = true;
  doneStatus ??= makeDoneStatus();
  statusSlot.before(...doneStatus);
}
```

## Why a state machine can do this

A reactive UI library has to find out, while your app runs, what a change affects. Either it renders again and compares the result with what's on the page (a virtual DOM), or it tracks which values each piece of the page read, so that a write can find them (signals). That work happens on every change, in the browser, and the code that does it ships with your app.

A Lucy machine can only change the way its transitions say it can. Every `assign` names the key it sets. Every state is declared, with the part of the view it shows. So for each event, in each state, the compiler already knows which keys change and which parts come and go, and it writes the DOM operations right there, in the transition. The question a reactive library answers at run time, a state machine has answered at compile time.

What that gets you:

- **No diffing and no dependency tracking.** An update is the assignment and the DOM writes for it, in the same function.
- **No runtime.** The module is still plain JavaScript that imports nothing. A machine without a view has no view code at all.
- **Updates you can read.** Each transition's DOM changes are a few lines of ordinary code, in the place you'd look for them.
- **Fast.** The [demos](demos/) include DBMon and the animating circles, the classic rendering benchmarks.

## Showing the context

`{key}` shows a key as text:

```lucy
view {
  <p class="greeting">Hello, {name}!</p>
}
```

`attr={key}` binds an attribute to a key. `value`, `checked`, `selected` and `indeterminate` are set as properties, so they stay right after someone types or clicks. Any other attribute is there for `true` and other values, as written, and gone for `false`, `null` and `undefined`. `aria-*` and `data-*` attributes are the exception: they're strings, so `true` and `false` are written as the words, `data-done="true"` and `data-done="false"`, and only `null` and `undefined` take them away:

```lucy
view {
  <li data-done={done}>
    <input type="checkbox" checked={done}>
    <input type="text" value={title}>
  </li>
}
```

A `<textarea>` and a `<select>` have no attribute for their value, so `value={key}` on them sets the property: a textarea's text, and the option a select has chosen. A select's value is set once its options are in it, and again whenever a list of machines inside it changes. On the server, a textarea's value is rendered as its text, and the matching option of a select (by its value, or else its text) is marked `selected`:

```lucy
machine form {
  initial state editing {
    edit => assign(notes, event.data.target.value) => editing
    pick => assign(size, event.data.target.value) => editing
  }

  view {
    <textarea value={notes} on:input={edit}></textarea>
    <select value={size} on:change={pick}>
      <option value="s">Small</option>
      <option value="m">Medium</option>
      <option value="l">Large</option>
    </select>
  }
}
```

```host
export const context = { notes: 'Leave at the door', size: 'm' };
```

A value written in the markup, `<textarea value="Notes">`, is the textarea's text. A textarea's text can't show a key, `<textarea>{notes}</textarea>`, since its text is raw: bind its `value` instead. When a select's options are a [list of machines](views/#lists-of-machines), on the server the list gives each one the select's value, `render(value)`, so a machine whose view is an `<option>` marks its own.

A binding can also be a path from a key, a key or a path with `!` in front, a test of a state (see [Showing a state](views/#showing-a-state)), or a literal:

```lucy
view {
  <p class="user" hidden={!signedIn}>{user.name} has {todos.length} todos</p>
  <button type="button" disabled={!user.admin} title={'Admins only'}>Delete all</button>
}
```

- A path, `{user.name}`, changes when its key is assigned, and for a [list of machines](views/#lists-of-machines), when the list changes, so `{todos.length}` keeps count.
- `!` turns a key or a path around: `hidden={!signedIn}`.
- A literal, `{'text'}`, `data-size={3}` or `hidden={true}`, never changes, so it's part of the markup: text, an attribute as written, a bare attribute for `true`, and none for `false` or `null`. An `aria-` or `data-` attribute writes `true` and `false` as words: `data-open={true}` is `data-open="true"`.

Up to liblucy 0.17, `aria-` and `data-` attributes followed the same rule as the rest, so `data-open={true}` wrote `data-open=""`, and `false` took it away. A selector like `[data-open]` now matches both values; write `[data-open="true"]`.

A binding never computes: no arithmetic, comparisons or calls. To show something worked out from the context, assign it.

### Keys in an attribute's text

A quoted attribute can have bindings in its text: keys, paths and literals, as anywhere else in a view. When any key in it is assigned, the whole attribute is set again:

```lucy
machine field {
  input status = 'idle'

  initial state shown {
    focus => assign(focus, 'field--focused') => shown
    blur => assign(focus, null) => shown
    check => assign(status, event.data) => shown
  }

  view {
    <p class="field field--{status} {focus}" title="Status: {status}">Status: {status}</p>
  }
}
```

- Each part shows as text does: nothing for `null` and `undefined`, and anything else as its string, so `true` and `false` show as words. A modifier that comes and goes is a key that holds it or `null`, like `focus` here.
- The attribute is always there, with its text exactly as written around the parts.
- A literal is folded into the text, so `{'{'}` writes a brace. Every `{` in a quoted attribute starts a binding, so a brace of your own needs it.
- `!` can't go in one, as `{!open}` would show the word `true` or `false`: bind the whole attribute instead, `hidden={!open}`. Neither can `is(...)`: style the attribute it would set, such as `[aria-selected="true"]`, or keep a flag. Nor can `checked`, `selected`, `indeterminate`, an `on:` event, or the `value` of a `<textarea>` or `<select>`; on other elements, a mixed `value` is set as the property.
- On the server it's part of `render()`'s HTML, escaped. With hydration, the browser keeps what the server rendered until one of its keys is next assigned.

### HTML from your code

`set:html={key}` makes a key's value an element's content, as HTML: code your own function highlighted, say, or a diagram it drew. When the key is assigned, the content is set again, as a whole:

```lucy
use './code.js' { highlight }

machine snippet {
  initial state shown {
    edit => assign(code, highlight) => shown
  }

  view {
    <pre class="snippet" set:html={code}></pre>
  }
}
```

```host
// Escapes what it's given first, then marks it up, so text from the
// cell's send button can't add HTML of its own.
const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const highlight = (context, event) =>
  escape(String(event.data ?? '')).replace(/\b(machine|state|view)\b/g, '<b>$1</b>');
export const context = { code: '<b>state</b> idle {}' };
```

**`set:html` isn't escaped.** The string goes into the page as HTML, exactly as it is, so it's only for HTML your own code made and trusts. Never put text from users in it without escaping it first: an `<img onerror="...">` in that text would run its script on your page.

- It takes a key or a path, `set:html={result.html}`. Not a literal (write markup in the view itself), not `!`, and not in a quoted attribute's text.
- The element is empty in the view, and can't be a void element like `<img>`, a `<textarea>` or a `<select>`.
- A string is the HTML. In the browser a DOM node is put in as it is, such as an SVG element a function built. `null` and `undefined` show nothing.
- On the server, `render()` writes the string as it is. Anything that isn't a string makes `render()` throw a `TypeError` that names the binding. With hydration, the browser keeps what the server rendered until the key is next assigned.

## Events

`on:event={name}` sends the machine the event `name` when the element fires the DOM event, any DOM event, with the DOM event as its data:

```lucy
use './dom.js' { inputValue }

machine greeter {
  initial state idle {
    input => assign(name, inputValue)
  }

  view {
    <input type="text" value={name} on:input={input}>
  }
}
```

```host
// From the view, the data is the DOM event; from the cell's send button,
// it's what you typed.
export const inputValue = (context, event) => event.data?.target?.value ?? String(event.data ?? '');
export const context = { name: '' };
```

__dom.js__

```js
export const inputValue = (context, event) => event.data.target.value;
```

Calling `preventDefault` is up to an action, like anything else the machine does.

## Elements for your code

`ref:name` names an element of the view, so your code can reach it: to focus a field, scroll a log to its end, or measure something. Every function the machine calls with `(context, event)`, which is its actions, guards, assigns, delays and services, then gets the machine's refs as a third argument:

```lucy
use './editor.js' { focusField }

machine editor {
  initial state editing {
    clear => assign(text, '') => action(focusField) => editing
  }

  view {
    <textarea ref:field value={text}></textarea>
    <button type="button" on:click={clear}>Clear</button>
  }
}
```

```host
export const focusField = (context, event, refs) => refs.field.focus();
export const context = { text: 'Some notes' };
```

- A ref is a name, not a binding: `ref:field` has no value. Each name is used once in a machine's view and its parts.
- Each machine has its own refs, so two machines on a page never reach each other's elements, and a function needn't look for one through the event or the document. A machine in a [list](views/#lists-of-machines) has its own too, which the functions it's given get.
- A ref in a [part](views/#parts-for-states) is `null` while the part isn't shown. On the server every ref is `null`, as there are no elements. With hydration they are the server's elements.
- The TypeScript declarations type them, `EditorRefs` here, with each element's own type (`HTMLTextAreaElement`, or `SVGSVGElement` in an `<svg>`) or `null`, so `refs.field` is checked.
- A machine that names no refs calls its functions with `(context, event)`, as before.

Attribute names that start with `on:`, `set:` or `ref:` are Lucy's, so any other name is plain HTML and can't clash with an attribute of a custom element. Other prefixes, such as SVG's `xlink:href`, are HTML's and are written as they are. `set:` with any name but `html` is an error, kept for later.

## Parts for states

`view(name) { }` in a state is a part of the view, put where the machine's view has `{part(name)}` while the machine is in that state, or in one of its children, and taken out when it leaves. Several states can fill the same place:

```lucy
use './api.js' { save }

machine note {
  initial state editing {
    save => saving
  }

  state saving {
    invoke(save) {
      done => editing
      error => failed
    }

    view(status) {
      <p class="status">Saving…</p>
    }
  }

  state failed {
    retry => saving

    view(status) {
      <p class="status">That didn't work. <button type="button" on:click={retry}>Try again</button></p>
    }
  }

  view {
    <textarea></textarea>
    <button type="button" on:click={save}>Save</button>
    {part(status)}
  }
}
```

```host
// In place of a server: saving takes a second and fails every other
// time, so you see both parts.
let tries = 0;
export const save = () =>
  new Promise((resolve, reject) => setTimeout(() => (++tries % 2 ? reject(new Error('offline')) : resolve()), 1000));
```

A part is made the first time its state is entered, and kept for the next time. A part can show a [list of machines](views/#lists-of-machines), or a [kept one](views/#a-machine-kept-in-a-key), too: what's appended or spawned before the part is made goes in when it is, and while its state isn't active the part keeps what's added, to show when it comes back. A list, or a kept machine, shows in one place only, as a machine's nodes can't be in two; showing it twice is a warning.

## Lists of machines

When a key holds a [list of machines](docs/language/#lists-of-machines) that have views, `{key}` shows their views, in order. `append` adds the new machine's view at the end and `remove` takes its view out; `clear` and `trim` take out the views of the machines they stop, and an [`each`](docs/language/#a-list-from-an-array) adds the views of all the machines it makes. Nothing else on the page is touched:

```lucy
machine todoItem {
  input title

  initial state active {}

  view {
    <li>{title}</li>
  }
}

machine todoList {
  initial state ready {
    add => append(todos, spawn(todoItem) {
      title = event.data
    }) => trim(todos, 5) => ready
    load => clear(todos) => append(todos, each(event.data, spawn(todoItem) {
      title = item
    })) => ready
    done => clear(todos) => ready
  }

  view {
    <ul>{todos}</ul>
    <p hidden={!todos.length}>{todos.length} to do</p>
  }
}
```

On the server, `render()` renders the list as it is, so a list made with `each` as the machine starts is in the HTML.

## A machine kept in a key

`{key}` where a key keeps one machine, from `assign(key, spawn(x))`, shows that machine's view in its place. This is how a piece of the page with states of its own is made: as a machine of its own, which the parent spawns and talks to with `send`, rather than as states running alongside the parent's.

```lucy
machine player {
  input track

  initial state playing {
    pause => paused

    view(controls) {
      <button type="button" on:click={pause}>Pause</button>
    }
  }

  state paused {
    play => playing

    view(controls) {
      <button type="button" on:click={play}>Play</button>
    }
  }

  view {
    <p class="player">{track} {part(controls)}</p>
  }
}

machine jukebox {
  initial state idle {
    pick => assign(nowPlaying, spawn(player) { track = event.data }) => playing
  }

  state playing {
    pick => assign(nowPlaying, spawn(player) { track = event.data })
    eject => stop(nowPlaying) => idle
  }

  view {
    <h3>Jukebox</h3>
    {nowPlaying}
  }
}
```

Send `pick` with a track's name, then pause and play it from its own buttons, and pick another.

- When the key is assigned, the view of the machine it holds now goes where the old one's was, so spawning another machine into it replaces the view in place. `stop(key)` takes it out, and a key that holds nothing, or `null`, shows nothing.
- The machine's own events, like `on:click` in its view, go to it, not through the parent.
- A kept machine, like a list, shows in one place only, in the view or one part, since a machine's nodes can't be in two places. A second place is a warning, and shows nothing.
- A machine of the same file shown in a list or kept in a key must have a view: showing one without is an error. One from elsewhere, imported or given as a symbol, is taken to have one.
- On the server, `render()` writes the machine's own `render()` in its place.

## Showing a state

`is(state)` is true while the machine is in a state, and `is(key, state)` while the machine kept in a key is. It's a binding like a key, with `!` in front if you want, so a view can show which state a machine is in without a flag for each state. Here a set of tabs is a machine kept in a key, and the page shows the panel of the tab it's in:

```lucy
machine tabs {
  initial state lucy {
    js => js
  }

  state js {
    lucy => lucy
  }

  view {
    <button type="button" role="tab" aria-selected={is(lucy)} on:click={lucy}>machine.lucy</button>
    <button type="button" role="tab" aria-selected={is(js)} on:click={js}>JavaScript</button>
  }
}

machine page {
  initial state shown {
    @entry => assign(files, spawn(tabs))
  }

  view {
    <div role="tablist">{files}</div>
    <p role="tabpanel" hidden={!is(files, lucy)}>The machine, as you wrote it.</p>
    <p role="tabpanel" hidden={!is(files, js)}>The JavaScript it compiles to.</p>
  }
}
```

Click the tabs: each button's `aria-selected` is `"true"` or `"false"`, and the panel for the tab shows.

- A nested state is its dotted path, `is(live.compiling)`, and a state with states inside it is true in any of them: `is(live)`.
- The key must be one some `assign(key, spawn(...))` fills. A list has no one state, so `is` of a list is an error, as is `is(context.key, …)`: write the key. A key that holds nothing makes it false.
- A state that doesn't exist is an error, for the machine's own states and for a machine of the same file. One imported, or given as a symbol, isn't checked.
- A binding with `is` is set again whenever the state changes, a kept machine's too, and before the parent handles its next event. So when the tabs send the page an event, the page's action already sees the right panel shown, and can focus something in it.
- A state with states inside it is entered once its first child is, after its own `@entry`, so in that `@entry` `is` of it is still false. A state with nothing inside is entered before its `@entry`.
- On the server, `render()` reads the states as it renders, so the HTML is the same, and hydration changes nothing as it takes over.
- `{is(js)}` as text shows `true` or `false`.

The same test goes in a [guard](language/#states): `run => guard(is(files, js)) => running`.

## Putting it on the page

A machine with a view has `dom`, a fragment to attach, and `nodes`, its top-level nodes:

```js
import { createGreeter } from './greeter.lucy';

const greeter = createGreeter({ context: { name: 'Ada' } }).start();
document.body.append(greeter.dom);
```

`nodes` stays when attaching empties the fragment. Where the top level has a key's text, a list, a kept machine or a part, `nodes` is read when you ask for it, so it has what they hold now; a view that starts with a list, a kept machine or a part begins with an empty comment, to mark where it starts. A view needn't have one root element. Its markup is parsed once, the first time a machine of its kind is made, and each machine clones it. Whitespace follows JSX's rule: text that's only whitespace with a line break goes, and lines are trimmed and joined with a space.

Views go in a file's named, top-level machines.

## Rendering on the server

Where a view runs is a compile option, and neither output has the other's code:

- **dom**, the default: the view is DOM, as above.
- **ssr**: the view is a string of HTML that `machine.render()` returns, from the machine's state and context when it's called. Text and attributes are escaped, each machine of a list renders its own view, and so does a kept machine, and a part is there while its state is.

```shell
lucyc --target ssr --out-file greeter.js greeter.lucy
```

The [Vite plugin](install/#vite) picks the target itself: modules for the server get `ssr`, and modules for the browser get `dom`. With [Astro](install/#astro), a machine with a view is a component, rendered on the server. Its slots are context keys, `children` and each named slot's name, which the view places with `set:html`.

### In TypeScript

A module's TypeScript declarations are the same for every target, so the browser's code and the server's check against the one `.d.ts`. They name a machine with a view both ways: `GreeterMachine`, with `dom` and `nodes` for the browser, and `GreeterServerMachine`, with `render()`. A factory's first type argument says which side the calling code is on, `'dom'` (the default) or `'ssr'`, and the options and the machine follow it. Server code says so:

```ts
import { createGreeter } from './greeter.lucy';

const greeter = createGreeter<'ssr'>({ context: { name: 'Ada' } }).start();
const html = greeter.render();
```

- On the `'ssr'` side, the machine is a `GreeterServerMachine` and there's no `hydrate` option, so nothing needs a cast. Browser code needs nothing: `createGreeter(options)` is the `'dom'` side.
- The side is in the types only. Nothing at run time or in the build checks it's right.
- A context type, when you give one, comes after the side: `createGreeter<'dom', GreeterContext>()`. This changed in liblucy 0.17, where the side was added: before, it came first, so `createGreeter<GreeterContext>()` needs the side put in front.
- A machine without a view is the same on both sides.
- The server's types mention DOM types (the browser's machine is declared beside it), so a TypeScript project that has only server code needs `"lib": ["dom"]`, or `"skipLibCheck": true`, in its `tsconfig.json`.

### Hydration

By default, the browser's machine makes its own view, which you put in place of the server's HTML. With hydration it takes over the server's HTML instead, keeping its nodes, so nothing is made twice and nothing flickers. Turn it on for both sides at once: `lucyc --hydrate`, or `{ hydrate: true }` in the Vite plugin or the Astro integration.

- The server's HTML marks where each key's text, list, kept machine and part is.
- In the browser, the machine takes the nodes under its `hydrate` option, an element whose children are what `render()` returned. The declarations require it on the browser's side, and `createGreeter<'ssr'>()` takes none. It sets nothing the server already rendered, apart from the value of a `<textarea>` or `<select>`, which it sets from the context, and has no markup to parse. The content of a `set:html` element stays as the server rendered it until its key is assigned, and its refs are the server's elements.
- The machine has to start with the context the server rendered it with. Lists, kept machines and parts are made again as it starts, in the places the server's were.
- A machine the module spawns, like an item of a list or a machine kept in a key, still makes its own view, since it can be made after the page has loaded.

Without hydration there's no code for it on either side.

## Limits, for now

- Markup the browser's HTML parser rearranges, such as a `<p>` inside a `<p>`, or a table without its `<tbody>`, isn't supported.
- The server renders a machine as it starts. Nothing waits for an `invoke` to finish.
