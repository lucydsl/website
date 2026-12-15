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

// The pages that count as documentation, for the nav's "docs" state.
const docsPages = ['/docs/', '/language-overview/', '/prism/', '/vscode-extension/'];
export function isDocs(pathname: string): boolean {
  return docsPages.some((page) => pathname.startsWith(page));
}

// The site as tmux windows: the status line across the top of every page.
export const windows = [
  { name: 'home', href: './', active: (path: string) => path === '/' },
  { name: 'docs', href: 'docs/', active: (path: string) => isDocs(path) && path !== '/install/' },
  { name: 'install', href: 'install/', active: (path: string) => path === '/install/' },
  { name: 'demos', href: 'demos/', active: (path: string) => path.startsWith('/demos/') },
  { name: 'playground', href: 'playground/', active: (path: string) => path.startsWith('/playground/') },
];

// Every page of documentation is a man page: its name and section, as
// `man` would print them in its header (section 1 commands, 3 libraries,
// 6 demos, 7 everything else).
export const manPages: { path: string; name: string; section: number; topic: string }[] = [
  { path: '/language-overview/', name: 'lucy-overview', section: 7, topic: 'overview' },
  { path: '/docs/language/', name: 'lucy-language', section: 7, topic: 'language' },
  { path: '/docs/views/', name: 'lucy-views', section: 7, topic: 'views' },
  { path: '/install/', name: 'lucy-install', section: 1, topic: 'install' },
  { path: '/docs/contributing/', name: 'lucy-contributing', section: 7, topic: 'contributing' },
  { path: '/prism/', name: 'lucy-prism', section: 3, topic: 'prism' },
  { path: '/vscode-extension/', name: 'lucy-vscode', section: 7, topic: 'vscode' },
  { path: '/demos/clock/', name: 'lucy-clock', section: 6, topic: 'clock' },
  { path: '/demos/dbmon/', name: 'lucy-dbmon', section: 6, topic: 'dbmon' },
  { path: '/demos/circles/', name: 'lucy-circles', section: 6, topic: 'circles' },
];

export function manPageOf(pathname: string): { name: string; section: number } {
  const page = manPages.find((entry) => entry.path === pathname);
  if (page) return page;
  const name = 'lucy-' + (pathname.split('/').filter(Boolean).join('-') || 'home');
  return { name, section: 7 };
}
