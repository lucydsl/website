---
layout: ../layouts/Page.astro
title: Install
lede: A native compiler, a JavaScript package, a plugin for Vite, and an integration for Astro.
---

## Installer

```bash
curl -sSf https://lucy.spooky.click/install.sh | bash
```

This will install the `lucyc` binary to your `$HOME/.lucy` folder. Open a new terminal and run:

```bash
lucyc --help
```

Then compile a Lucy file to a JavaScript module with:

```bash
lucyc --out-file toggle.js toggle.lucy
```

This writes `toggle.js` and, beside it, its TypeScript declarations in `toggle.d.ts`. To get the two as one TypeScript module, which Node can run as it is, use `--ts`:

```bash
lucyc --ts --out-file toggle.ts toggle.lucy
```

## JavaScript

The compiler is also available as a JavaScript package, [@lucy/liblucy](https://www.npmjs.com/package/@lucy/liblucy), which runs the compiler as WebAssembly in Node.js or the browser. This is what the Vite plugin uses, and you can use it directly:

```shell
npm install @lucy/liblucy
```

```js
import { ready, compile } from '@lucy/liblucy';

await ready;

const { js, dts } = compile(source, 'toggle.lucy');
```

`compile(source, filename, options)` returns an object whose `js` is the compiled module and whose `dts` is its TypeScript declarations. Pass `{ format: 'ts' }` as the options to get one TypeScript module instead, as `ts`. For machines with [views](docs/views/), `{ target: 'ssr' }` compiles them for a server, and `{ hydrate: true }` for hydration. It also returns the compile's `warnings`, each with a `message`, and the `line` and `column` it's about. If the source doesn't compile, `compile` throws an error whose `diagnostics` lists the errors and warnings, each with a `severity` as well. `compile` prints them to the console too, as `lucyc` does; pass `{ print: false }` to report them yourself instead.

## Vite

[Vite](https://vite.dev/) users can use the [@lucy/vite](https://www.npmjs.com/package/@lucy/vite) plugin to import `.lucy` files. It needs Vite 6.3 or later. Install the plugin:

```shell
npm install @lucy/vite --save-dev
```

And add it to your config:

__vite.config.js__

```js
import { defineConfig } from 'vite';
import lucy from '@lucy/vite';

export default defineConfig({
  plugins: [lucy()]
});
```

Then import a `.lucy` file from your JavaScript. Each machine in the file is exported as a function that creates it:

```js
import { createToggle } from './toggle.lucy';

const toggle = createToggle().start();
```

This works in the dev server and in builds. A file that doesn't compile fails the build, with every error and the first one's file and line. The compiler's warnings show in Vite's output, each at its file and line.

The imports are typed, too. The plugin writes TypeScript declarations beside each `.lucy` file as it compiles it (`toggle.lucy` gets `toggle.lucy.d.ts`), and TypeScript reads them with no extra configuration. Commit them, or add `*.lucy.d.ts` to your `.gitignore` and build before you type check. Pass `{ dts: false }` to turn them off.

Machines with [views](docs/views/) are compiled for where each module runs: for the server in server-side rendering, where a view is the HTML `machine.render()` returns, and for the DOM in the browser. Pass `{ hydrate: true }` to compile both sides for [hydration](docs/views/#hydration). Both sides share the one `.d.ts`; server code names its side to get the server's machine, `createGreeter<'ssr'>(options)` (see [In TypeScript](docs/views/#in-typescript)).

## Astro

[Astro](https://astro.build/) sites can use the [@lucy/astro](https://www.npmjs.com/package/@lucy/astro) integration. It adds the Vite plugin, and makes each machine with a [view](docs/views/) a component, rendered on the server. Install it:

```shell
npm install @lucy/astro
```

And add it to your config:

__astro.config.mjs__

```js
import { defineConfig } from 'astro/config';
import lucy from '@lucy/astro';

export default defineConfig({
  integrations: [lucy()]
});
```

Each machine with a view is exported as a component named after it: `Greeter` for `machine greeter`. Its props are the context it starts with, typed from the Lucy file, with its inputs required:

```astro
---
import { Greeter } from '../machines/greeter.lucy';
---
<Greeter name="Ada" />
<Greeter name="Ada" client:load />
```

Without a `client:` directive, the page gets the machine's HTML and no JavaScript for it. With one, the machine starts again in the browser, with the same props, and its view replaces the server's HTML. Pass `{ hydrate: true }` to have it take over the server's HTML instead (`client:only` can't be used then, as there's nothing to take over). The integration takes the Vite plugin's options too, such as `dts`.

The props are plain data, as for any island, so a machine's `:symbols` can't be given to one that runs in the browser.

A component's slots are context keys: its children (the default slot) are `children`, as Astro calls them, and a named slot is the key of its name, so `slot="footer"` is `footer`. The view places one with [`set:html`](docs/views/#html-from-your-code). Here a menu opens and closes around a sidebar the page renders:

```lucy
machine menu {
  initial state closed {
    toggle => assign(open, true) => opened
  }

  state opened {
    toggle => assign(open, false) => closed
  }

  view {
    <button type="button" on:click={toggle}>Menu</button>
    <nav hidden={!open} set:html={children}></nav>
    <footer set:html={footer}></footer>
  }
}
```

```astro
---
import { Menu } from '../machines/menu.lucy';
import Sidebar from '../components/Sidebar.astro';
---
<Menu client:load>
  <Sidebar />
  <p slot="footer">Last updated today.</p>
</Menu>
```

On the server the slot's HTML is in the context the machine starts with, and `render()` writes it where the view says. In the browser the machine gets the same HTML: with hydration it keeps the server's nodes, and without, `set:html` puts the HTML back. Islands inside a slot work either way. A machine that doesn't use a slot's key ignores the slot, and a prop with a slot's name (`children`, or `footer` beside a `slot="footer"`) is an error. `set:html` doesn't escape what it's given, but here that's the HTML Astro rendered from your own page. In an island each slot is inside Astro's `<astro-slot>` element (`display: contents`), so a selector like `nav > ul` won't reach into it.
