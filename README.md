# Lucy website

The site at https://lucy.spooky.click/, built with [Astro](https://astro.build/).

- `src/pages/`: one file per page. Most are Markdown; the home page (`index.astro`), the playground (`playground/index.astro`) and the docs index (`docs/index.astro`) are hand-written.
- `src/layouts/`: `Site` (the document shell: head, header, footer), `Page` (content pages, as notebooks: a head with the page's path, title and `lede` from the frontmatter, then the content) and `Language` (the language guide, with its outline from the `sections` frontmatter). Markdown pages start their sections at `##`; the layout writes the `h1` from `title`.
- `src/components/`: the top bar (`Nav`, whose menu below lg is `src/menu.lucy`, an island around the `Sidebar` as its slot), the notebooks list (`Sidebar`), the status bar (`Footer`), a notebook's head (`PageHead`), the guide's `Outline`, `Cell`, `<base>`, stylesheets and icons.
- `src/components/Workbench.astro` and `src/workbench/`: the workbench, on the playground. It's Lucy machines with views (`workbench.lucy`: the workbench, its tabs, runs and share button, with what it calls in `workbench-host.ts`), rendered at build time with its example compiled by `@lucy/liblucy` in Node (`render.ts`), so without JavaScript it still shows real output. In the browser the same machine takes over (`start.ts`): it loads the same compiler as WebAssembly, recompiles as you type (debounced), shows the JavaScript, `.d.ts`, TypeScript and the problems at their line and column, and runs the machine in a sandboxed iframe (`runner.js`), with buttons for its events (read from the source by `events.ts`), its context, a log, and its view. `codec.ts` keeps the source in the address (`#example=toggle`, or `#lucy=…&host=…`).
- `src/workbench/examples/<id>/`: the workbench's examples: `machine.lucy`, and `host.js` with what its `use` imports and `:symbols` name. Each must compile with no errors or warnings; list new ones in `examples.ts`.
- `src/notebook/`: the notebook. `kernel.ts` is what everything on a page shares: the compiler (loaded once, the first time something needs it), the execution count `[n]`, and the sandboxed page a machine runs in. A cell is a Lucy machine with a view, `cell.lucy` (the cell, and the sessions, problems and log lines it spawns), with what isn't its state in `cell-host.ts` (the compiler, the editor's keys, localStorage, and the words it shows); `render.ts` renders it on the server, and `notebook.ts` takes every cell on the page over in the browser and runs "Run all". `runner-link.ts` is the actor that hears a sandboxed iframe's runner and tells its machine; the machine posts to the runner through the iframe's ref. Highlighted code and state diagrams are made by the host and put in the views with `set:html`. The home page's console is `console.lucy` (the console, and its screen, lines and keypad), an island (`@lucy/astro`), with its commands in `console-host.ts`. `graph.ts` draws a machine's state diagram.
- `src/markdown/cells.ts`: makes each docs Lucy block that compiles on its own (checked with the compiler at build time) a cell: a `<lucy-cell data-cell>` placeholder, which `Site.astro` renders with `render.ts`. A ```` ```host ```` block right after one is that cell's host.js (the guards, actions and imports its machine uses), which the cell takes and shows under the machine; write one where the stand-ins (guards that always pass, imports that do nothing) would make an example meaningless. `src/components/Cell.astro` is the same cell for hand-written pages.
- `src/components/Console.astro`: the console at the top of the home page, `src/notebook/console.lucy` as an island: a session (`cat toggle`, `run toggle`) rendered at build time, and live in the browser.
- State diagrams: `runner.js` explores the compiled machine (a private copy of the module with its table of states exposed, everything the host supplies stubbed, timers and promises caught and fired by hand), and posts its states and transitions; `graph.ts` draws them as an arc diagram (states in source order, nested machines boxed, transitions forward over the row and back under it, guarded ones dashed), lit at the current state. Cells, the console and the playground show it.
- `public/_headers`: lets the sandboxed iframe (which has no origin of its own) load the site's fonts.
- `src/markdown/toc-and-anchors.ts`: heading ids, `#` anchor links and the `@[toc]` table of contents.
- `src/prism.ts`: adds Lucy to Prism, which highlights code in Markdown and through `<Prism>` on the home page.
- `public/`: copied as is: `styles/`, `fonts/`, `images/` and `install.sh` (served at `/install.sh`).

## Design

"Notebook": the site is a computational notebook, and every Lucy example on it is a live cell. A cell compiles its machine with the real compiler (WebAssembly, in the page) a screen before it scrolls into view, and runs it in a sandboxed iframe: under the code are the machine's state, its events as buttons (with data), its state diagram, its view, a log, its host.js, and the compiled JavaScript and `.d.ts`. The code is editable; it recompiles as you type (Shift+Enter reruns it), and the edit is kept in this browser (localStorage, per page and cell) until you press "reset". Execution counts (`[3]`) hang in the gutter as a notebook's do; the focused cell gets an indigo bar.

- The home page is "Lucy, in seven cells". It opens with a console on the same kernel (the count goes on from it to the cells): `ls`, `cat`, `run`, `lucyc`, `edit`, `docs`, then a running machine's events, typed or tapped (keys under the prompt, for phones). Then the workbench's examples as cells, one idea each, with text between them; then installing and the demos.
- The docs are notebooks too: every `lucy` block that compiles on its own becomes a cell (`src/markdown/cells.ts`, checked by the compiler at build time); fragments stay plain code, labelled as such.
- The chrome is a notebook app's: a top bar with "Run all" (on pages with cells; the layouts count them at build time, as they do for the head's "N cells run" line, so nothing appears after load), the notebooks list on the left (the language guide's outline under its entry), and a status bar.
- The playground is the scratch notebook: the workbench, with room to work.
- It follows the system's light or dark theme (`light-dark()` roles). Type is Inter and JetBrains Mono, self-hosted from Fontsource in `public/fonts/` (latin subsets, OFL).

## Styles

The CSS in `public/styles/` follows [Tideway](https://tidewaystyle.com/) (its skills are in `.claude/skills/`): every value is a token from `tokens.css`, colour comes from the semantic roles there, and every class is flat BEM (`block__element--modifier`), one class per selector.

- `tokens.css`: Tideway's scales, plus the site's own palette and the few off-scale sizes its look depends on (named `--*-lucy-*`), the semantic roles (each a light-dark pair), and the syntax roles. Loaded first.
- `base.css`: the reset and element defaults, the only bare element selectors.
- `fonts.css`: the `@font-face` rules.
- `main.css` (the bar, the desk and sidebar, a notebook's head, the status bar, and small shared blocks), `cell.css`, `graph.css` (the state diagram), `console.css`, `home.css`, `language.css`, `docs.css`, `demos.css`, `workbench.css`, `playground.css`: one BEM block per component.
- Documented exceptions, for markup the site doesn't write: `prose.css` styles rendered Markdown under a `.prose` block, `prism.css` styles Prism's generated `.token` classes, and `stage.css` styles a machine's view inside a cell or the workbench.

Breakpoints are Tideway's, mobile-first: `sm` 640px, `md` 768px, `lg` 1024px.

Pages link relative to a `<base href>` at the site root, so write links like `docs/language/`, not `/docs/language/`.

## Develop

Needs Node 24 (Volta picks it up from `package.json`).

```sh
npm install
npm run dev      # http://localhost:4321/
npm run build    # into dist/
npm run check    # astro check
```

## Deploy

The site is a static-assets Cloudflare Worker, `lucy-website`, on the custom domain lucy.spooky.click (see `wrangler.jsonc`). Workers Builds deploys every push to `main`: it runs `npm run build`, then `npx wrangler deploy`. Pull requests get a preview build (`npm run build`, then `npx wrangler preview`), linked from the PR. To deploy by hand, build, then run `npx wrangler deploy`.

Prism is pinned to 1.25.0 (with an npm override) because later versions tokenize JavaScript object keys and shell flags differently, which changes the colors of the code samples.
