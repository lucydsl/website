// The manual: every page of documentation, in reading order, grouped the
// way the sidebar shows them. The sidebar, the docs index, the home page's
// contents, previous/next and the search all read this one list.
import { demos } from './demos/index.ts';

export interface Entry {
  title: string;
  href: string;
  // One line about the page, for the contents.
  text?: string;
  // A link into a page rather than a page of its own: in the sidebar, but
  // not in previous/next.
  anchor?: boolean;
}

export interface Group {
  name: string;
  entries: Entry[];
}

export const groups: Group[] = [
  {
    name: 'start',
    entries: [
      { title: 'Install', href: 'install/', text: 'The native compiler, the JavaScript package, the Vite plugin and the Astro integration.' },
      { title: 'Language Overview', href: 'language-overview/', text: 'States, transitions, context, actions and guards on one page: the few concepts you need to build any machine.' },
    ],
  },
  {
    name: 'language',
    entries: [
      { title: 'Language Guide', href: 'docs/language/', text: 'The elements of Lucy’s syntax, section by section, with examples of how to build machines.' },
      { title: 'Views', href: 'docs/views/', text: 'A machine’s view, compiled to the exact DOM operations each transition makes. Rendering on the server, and hydration.' },
    ],
  },
  {
    name: 'demos',
    entries: [
      { title: 'All demos', href: 'demos/', text: 'Machines with views, each running on a page of its own.' },
      ...demos.map((demo) => ({ title: demo.title, href: `demos/${demo.slug}/`, text: demo.description })),
    ],
  },
  {
    name: 'tooling',
    entries: [
      { title: 'Vite', href: 'install/#vite', anchor: true },
      { title: 'Astro', href: 'install/#astro', anchor: true },
      { title: 'Prism Plugin', href: 'prism/', text: 'Highlight Lucy, and Lucy inside JavaScript template literals, with Prism.' },
      { title: 'VSCode Extension', href: 'vscode-extension/', text: 'Syntax highlighting for .lucy files and for Lucy embedded in JavaScript.' },
    ],
  },
  {
    name: 'project',
    entries: [
      { title: 'Contributing', href: 'docs/contributing/', text: 'How to build and test liblucy, Lucy’s compiler, and how its C sources are laid out.' },
      { title: 'GitHub', href: 'https://github.com/lucydsl/liblucy', anchor: true },
    ],
  },
];

// The pages in reading order, for previous/next.
export const pages: Entry[] = groups.flatMap((group) => group.entries.filter((entry) => !entry.anchor));

// "/docs/language/" -> "docs/language/", the form the entries use.
const fromRoot = (pathname: string) => pathname.replace(/^\//, '');

export function isCurrent(entry: Entry, pathname: string): boolean {
  return !entry.anchor && entry.href === fromRoot(pathname);
}

export function neighbours(pathname: string): { prev?: Entry; next?: Entry } {
  const i = pages.findIndex((page) => page.href === fromRoot(pathname));
  if (i === -1) return {};
  return { prev: pages[i - 1], next: pages[i + 1] };
}

// A page's state name, as the breadcrumb and previous/next write it:
// "docs/language/" -> "docs.language".
export function stateName(href: string): string {
  return href.split('#')[0].split('/').filter(Boolean).join('.') || 'home';
}

// The pages with a heading of their own: the hand-written index pages have
// none in Markdown, so they're listed by title only.
export interface Heading {
  depth: number;
  slug: string;
  text: string;
}

interface MarkdownModule {
  frontmatter: { title: string };
  getHeadings: () => Heading[];
}

const markdown = import.meta.glob<MarkdownModule>('./pages/**/*.md', { eager: true });

// The Markdown pages' headings, by href. Their text starts with the "#" of
// the anchor link the toc-and-anchors plugin prepends; drop it.
export const headingsByPage: Record<string, Heading[]> = Object.fromEntries(
  Object.entries(markdown).map(([file, module]) => {
    const href = file.replace(/^\.\/pages\//, '').replace(/\.md$/, '/').replace(/(^|\/)index\/$/, '$1');
    return [href, cleanHeadings(module.getHeadings())];
  }),
);

export function cleanHeadings(headings: Heading[] = []): Heading[] {
  return headings.map((heading) => ({ ...heading, text: heading.text.replace(/^#\s*/, '') }));
}
