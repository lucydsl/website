// Prism, loaded in the browser, highlights every code block on the page when
// it starts, unless told not to. The site's blocks are highlighted when it's
// built, so the workbench's Prism only highlights what it's asked to.
// Imported before Prism so that this runs first.
(globalThis as { Prism?: { manual?: boolean } }).Prism ??= { manual: true };
export {};
