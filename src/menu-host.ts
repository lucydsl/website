// What menu.lucy calls, with (context, event, refs) as Lucy calls it.
type Fn<T> = (context: unknown, event: { data?: any }, refs: { menu: HTMLDetailsElement | null; button: HTMLElement | null }) => T;

export const isEscape: Fn<boolean> = (context, event) => event.data?.key === 'Escape';

// Close the menu, if it's open, and go back to its button.
export const close: Fn<void> = (context, event, refs) => {
  if (!refs.menu?.open) return;
  refs.menu.open = false;
  refs.button?.focus();
};
