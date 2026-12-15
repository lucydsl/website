# Lucy website

The site at https://lucy.spooky.click/, built with [Astro](https://astro.build/).

- `src/pages/`: one file per page. Most are Markdown; the home page (`index.astro`), the playground (`playground/index.astro`) and the docs index (`docs/index.astro`) are hand-written.
- `src/layouts/`: `Site` (the document shell: head, header, footer), `Page` (content pages: a chapter opening with the page's number, title and `lede` from the frontmatter, then the content beside a margin column) and `Language` (the language guide, with its numbered contents from the `sections` frontmatter in the margin). Markdown pages start their sections at `##`; the layout writes the `h1` from `title`.
- `src/components/`: the masthead (`Nav`), the colophon (`Footer`), the chapter opening (`PageHead`), the numbered `Contents`, `<base>`, stylesheets and icons.
- `src/components/Workbench.astro` and `src/workbench/`: the workbench, on the home page and the playground. It's rendered at build time with its example compiled by `@lucy/liblucy` in Node, so without JavaScript it still shows real output. In the browser `workbench.ts` loads the same compiler as WebAssembly, recompiles as you type (debounced), shows the JavaScript, `.d.ts`, TypeScript and the problems at their line and column, and runs the machine in a sandboxed iframe (`runner.js`), with buttons for its events (read from the source by `events.ts`), its context, a log, and its view. `codec.ts` keeps the source in the address (`#example=toggle`, or `#lucy=…&host=…`).
- `src/workbench/examples/<id>/`: the workbench's examples: `machine.lucy`, and `host.js` with what its `use` imports and `:symbols` name. Each must compile with no errors or warnings; list new ones in `examples.ts`.
- `src/markdown/playground-links.ts`: a "run it" link on each docs Lucy block that compiles on its own (checked with the compiler at build time), opening it in the playground.
- `public/_headers`: lets the sandboxed iframe (which has no origin of its own) load the site's fonts.
- `src/markdown/toc-and-anchors.ts`: heading ids, `#` anchor links and the `@[toc]` table of contents.
- `src/prism.ts`: adds Lucy to Prism, which highlights code in Markdown and through `<Prism>` on the home page.
- `public/`: copied as is: `styles/`, `fonts/`, `images/` and `install.sh` (served at `/install.sh`).

## Design

"Broadsheet": the site is set like a Swiss poster and a printed manual. Paper, black ink and one signal red; one family, Archivo (a variable grotesk, condensed for display and regular for reading), and IBM Plex Mono for code, self-hosted from Fontsource in `public/fonts/` (latin subsets, OFL). Everything sits on a twelve-column grid from md up.

- The masthead is a heavy rule, the name, and the sections numbered across the top; the current one is marked in red.
- The home page is a poster ("Lucy", huge, its full stop the red initial-state dot), then Fig. 1 (the toggle as a diagram, its source, and all of the JavaScript it compiles to, compiled when the site is built), six numbered propositions, the demos with the clock running, an install ledger, and a red band to the playground.
- The docs are a manual: `src/site.ts` numbers them as chapters (`chapters`), each page opens with its chapter number, a running head stays in the margin column, and the prose numbers its sections (1, 1.1) with CSS counters. The language guide keeps its contents in the margin, numbered the same way.
- Code is printed in the same three inks: red for the language's words, black for what you read, graphite for punctuation and comments.
- The colophon indexes the site in reverse and ends, as a statechart does, at the final state.

## Styles

The CSS in `public/styles/` follows [Tideway](https://tidewaystyle.com/) (its skills are in `.claude/skills/`): every value is a token from `tokens.css`, colour comes from the semantic roles there, and every class is flat BEM (`block__element--modifier`), one class per selector.

- `tokens.css`: Tideway's scales, plus the site's own palette, widths and the few off-scale sizes its look depends on (named `--*-lucy-*`), the semantic roles, and the syntax roles. Loaded first.
- `base.css`: the reset and element defaults, the only bare element selectors.
- `fonts.css`: the `@font-face` rules.
- `main.css` (masthead, chapter openings, the sheet, colophon, and small shared blocks), `home.css`, `language.css`, `docs.css`, `demos.css`, `workbench.css`, `playground.css`: one BEM block per component.
- Two documented exceptions, for markup the site doesn't write: `prose.css` styles rendered Markdown (headings, anchors, inline code) under a `.prose` block, and `prism.css` styles Prism's generated `.token` classes (its block rules are wrapped in `:where()`, so a class passed to `<Prism class="...">` can restyle a block). `stage.css` is the same kind of exception, for a machine's view in the workbench.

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
