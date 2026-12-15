# Lucy website

The site at https://lucy.spooky.click/, built with [Astro](https://astro.build/).

- `src/pages/`: one file per page. Most are Markdown; the home page (`index.astro`), the playground (`playground/index.astro`) and the docs index (`docs/index.astro`) are hand-written.
- `src/layouts/`: `Site` (the document shell: head, status line, logout footer), `Page` (content pages as man pages: the header line, NAME from `title` and `lede`, the content, the footer line) and `Language` (the language guide, with a SECTIONS list from the `sections` frontmatter). Markdown pages start their sections at `##`; the layout writes the `h1` from `title`.
- `src/components/`: the tmux status line (`Nav`), the logout footer (`Footer`), the man page header (`PageHead`) and footer line (`ManFoot`), `<base>`, stylesheets and icons. `src/site.ts` lists the status line's windows and each page's man name and section.
- `src/terminal/terminal.ts`: `<lucy-terminal>`, the home page's REPL. It uses the workbench's compiler, examples and runner: `ls`, `cat`, `lucyc` (`--ts`, `--dts`), `run` (then type an event to send it; `state`, `context`, `exit`), `edit` (a scratch file), `man`, `open`, `install`, `help`. The transcript before the prompt is written at build time, so without JavaScript the page still reads as a session.
- `src/components/Workbench.astro` and `src/workbench/`: the workbench, on the home page and the playground. It's rendered at build time with its example compiled by `@lucy/liblucy` in Node, so without JavaScript it still shows real output. In the browser `workbench.ts` loads the same compiler as WebAssembly, recompiles as you type (debounced), shows the JavaScript, `.d.ts`, TypeScript and the problems at their line and column, and runs the machine in a sandboxed iframe (`runner.js`), with buttons for its events (read from the source by `events.ts`), its context, a log, and its view. `codec.ts` keeps the source in the address (`#example=toggle`, or `#lucy=…&host=…`).
- `src/workbench/examples/<id>/`: the workbench's examples: `machine.lucy`, and `host.js` with what its `use` imports and `:symbols` name. Each must compile with no errors or warnings; list new ones in `examples.ts`.
- `src/markdown/playground-links.ts`: a "run it in the playground" link on each docs Lucy block that compiles on its own (checked with the compiler at build time), opening it in the playground.
- `public/_headers`: lets the sandboxed iframe (which has no origin of its own) load the site's fonts.
- `src/markdown/toc-and-anchors.ts`: heading ids, `#` anchor links and the `@[toc]` table of contents.
- `src/prism.ts`: adds Lucy to Prism, which highlights code in Markdown and through `<Prism>` on the home page.
- `public/`: copied as is: `styles/`, `fonts/`, `images/` and `install.sh` (served at `/install.sh`).

## Design

"Terminal": the site is a terminal session, in amber phosphor on black. The status line along the top is tmux's, its windows the site's sections (`0:home* 1:docs ...`). The home page is a live REPL running Lucy's compiler as WebAssembly: `cat` an example, `lucyc` it, `run` it and type events at it, with the machine's view shown in the session; tappable commands sit under the prompt for phones. Under it is LUCY(1), the manual page: NAME, SYNOPSIS, DESCRIPTION (the ideas, each with a command to try), INSTALL, DEMOS, SEE ALSO. Every docs page is a man page (LUCY-LANGUAGE(7), LUCY-INSTALL(1)...), the docs index is `apropos lucy`, and the playground is the workbench opened by `edit`.

Everything is one face, IBM Plex Mono, at one size; emphasis is what a terminal has: bright and dim intensity, bold, underline, and inverse video. Self-hosted from Fontsource in `public/fonts/` (latin subsets, OFL).

## Styles

The CSS in `public/styles/` follows [Tideway](https://tidewaystyle.com/) (its skills are in `.claude/skills/`): every value is a token from `tokens.css`, colour comes from the semantic roles there, and every class is flat BEM (`block__element--modifier`), one class per selector.

- `tokens.css`: Tideway's scales, plus the site's own palette and the few off-scale sizes its look depends on (named `--*-lucy-*`), the semantic roles, and the syntax roles (intensity, not hue). Loaded first.
- `base.css`: the reset and element defaults, the only bare element selectors.
- `fonts.css`: the `@font-face` rules.
- `main.css` (status line, man page header, sections and footer line, logout, and small shared blocks), `terminal.css`, `home.css`, `language.css`, `docs.css`, `demos.css`, `playground.css`, `workbench.css`: one BEM block per component.
- Two documented exceptions, for markup the site doesn't write: `prose.css` styles rendered Markdown (headings, anchors, inline code) under a `.prose` block, and `prism.css` styles Prism's generated `.token` classes (its block rules are wrapped in `:where()`, so a class passed to `<Prism class="...">` can restyle a block).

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
