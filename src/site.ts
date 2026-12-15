// Every page sets <base href> to the site root as a relative path ("./",
// "../", "../../"), so links and assets are written relative to the root
// and the site works from any directory.
export function baseUrl(pathname: string): string {
  const depth = pathname.split('/').filter(Boolean).length;
  return depth === 0 ? './' : '../'.repeat(depth);
}

// The page's own path from the <base>, for in-page links ("docs/language/").
export function fromBase(pathname: string): string {
  return pathname.slice(1);
}

// Each page is a state of the site, named the way a Lucy machine reports a
// nested state: a dotted path. "/docs/language/" -> "docs.language".
export function statePath(pathname: string): string {
  return pathname.split('/').filter(Boolean).join('.') || 'home';
}

// The docs are a book: its chapters, in reading order. Each chapter page
// opens with its number and ends with transitions to its neighbours, and
// the docs index is the book's contents.
export interface Chapter {
  numeral: string;
  title: string;
  href: string;
  text: string;
}

export const chapters: Chapter[] = [
  {
    numeral: 'I',
    title: 'Language Overview',
    href: 'language-overview/',
    text: 'States, transitions, context, actions and guards on one page: the few concepts you need to build any machine.',
  },
  {
    numeral: 'II',
    title: 'Install',
    href: 'install/',
    text: 'The native compiler, the JavaScript package, the Vite plugin and the Astro integration.',
  },
  {
    numeral: 'III',
    title: 'Language Guide',
    href: 'docs/language/',
    text: 'The elements of Lucy’s syntax, section by section, with examples of how to build machines.',
  },
  {
    numeral: 'IV',
    title: 'Views',
    href: 'docs/views/',
    text: 'A machine’s view, compiled to the exact DOM operations each transition makes. Rendering on the server, and hydration.',
  },
  {
    numeral: 'V',
    title: 'Prism Plugin',
    href: 'prism/',
    text: 'Highlight Lucy, and Lucy inside JavaScript template literals, with Prism.',
  },
  {
    numeral: 'VI',
    title: 'VSCode Extension',
    href: 'vscode-extension/',
    text: 'Syntax highlighting for .lucy files and for Lucy embedded in JavaScript.',
  },
  {
    numeral: 'VII',
    title: 'Contributing',
    href: 'docs/contributing/',
    text: 'How to build and test liblucy, Lucy’s compiler, and how its C sources are laid out.',
  },
];

// The chapter a page is, with the chapters before and after it, or
// undefined for a page that isn't one (the demos, the 404).
export function chapterAt(pathname: string) {
  const index = chapters.findIndex((chapter) => '/' + chapter.href === pathname);
  if (index === -1) return undefined;
  return { chapter: chapters[index], previous: chapters[index - 1], next: chapters[index + 1] };
}

// The pages that count as documentation, for the nav's "docs" state.
export function isDocs(pathname: string): boolean {
  return pathname === '/docs/' || chapterAt(pathname) !== undefined;
}
