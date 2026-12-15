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

// The pages that count as documentation, for the nav's "docs" state.
const docsPages = ['/docs/', '/language-overview/', '/prism/', '/vscode-extension/'];
export function isDocs(pathname: string): boolean {
  return docsPages.some((page) => pathname.startsWith(page));
}

// The documentation, numbered like the chapters of a manual. The docs
// index lists them, each page's header and running head shows its number,
// and the colophon indexes them.
export interface Chapter {
  number: string;
  name: string;
  href: string;
  text: string;
}

export const chapters: Chapter[] = [
  {
    number: '01',
    name: 'Language Overview',
    href: 'language-overview/',
    text: 'States, transitions, context, actions and guards on one page: the few concepts you need to build any machine.',
  },
  {
    number: '02',
    name: 'Language Guide',
    href: 'docs/language/',
    text: 'The elements of Lucy’s syntax, section by section, with examples of how to build machines.',
  },
  {
    number: '03',
    name: 'Views',
    href: 'docs/views/',
    text: 'A machine’s view, compiled to the exact DOM operations each transition makes. Rendering on the server, and hydration.',
  },
  {
    number: '04',
    name: 'Install',
    href: 'install/',
    text: 'The native compiler, the JavaScript package, the Vite plugin and the Astro integration.',
  },
  {
    number: '05',
    name: 'Prism Plugin',
    href: 'prism/',
    text: 'Highlight Lucy, and Lucy inside JavaScript template literals, with Prism.',
  },
  {
    number: '06',
    name: 'VSCode Extension',
    href: 'vscode-extension/',
    text: 'Syntax highlighting for .lucy files and for Lucy embedded in JavaScript.',
  },
  {
    number: '07',
    name: 'Contributing',
    href: 'docs/contributing/',
    text: 'How to build and test liblucy, Lucy’s compiler, and how its C sources are laid out.',
  },
];

// The chapter a page is, if it's one ("/docs/views/" -> 03).
export function chapterOf(pathname: string): Chapter | undefined {
  return chapters.find((chapter) => '/' + chapter.href === pathname);
}
