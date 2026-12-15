// The events a machine has transitions on, read from its Lucy source, for
// the run pane's buttons. It's a reading of the text, not the compiler's,
// so it's kept simple: the lines that start with an event and `=>`, and the
// `event` declarations, inside the machine's block. What's inside an
// invoke's block (its `done` and `error`) and a view is left out, as those
// come from elsewhere.

// The body of each `name { ... }` block that starts at `start`, by braces.
function blockEnd(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}' && --depth === 0) return i + 1;
  }
  return text.length;
}

// Removes every block whose head matches `head` (a regex ending at its "{").
function without(text: string, head: RegExp): string {
  let out = text;
  for (let match = head.exec(out); match; match = head.exec(out)) {
    const open = match.index + match[0].length - 1;
    out = out.slice(0, match.index) + out.slice(blockEnd(out, open));
    head.lastIndex = match.index;
  }
  return out;
}

// The top-level `machine name { }` blocks, by name.
function topMachines(text: string): Map<string, [number, number]> {
  const machines = new Map<string, [number, number]>();
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}') depth--;
    else if (depth === 0) {
      const match = /^machine\s+([A-Za-z_]\w*)\s*\{/.exec(text.slice(i));
      if (match && (i === 0 || /\s/.test(text[i - 1]))) {
        const end = blockEnd(text, i + match[0].length - 1);
        machines.set(match[1], [i, end]);
        i = end - 1;
      }
    }
  }
  return machines;
}

export function machineEvents(source: string, machine?: string): string[] {
  let text = source.replace(/\/\/[^\n]*/g, '');
  const machines = topMachines(text);
  if (machine) {
    const range = machines.get(machine);
    if (!range) return [];
    text = text.slice(...range);
  } else {
    for (const [start, end] of [...machines.values()].reverse()) text = text.slice(0, start) + text.slice(end);
  }
  text = without(text, /invoke\s*\([^)]*\)\s*\{/g);
  text = without(text, /view\s*(\([^)]*\))?\s*\{/g);
  const events = new Set<string>();
  for (const match of text.matchAll(/^\s*event\s+([A-Za-z_]\w*)/gm)) events.add(match[1]);
  for (const match of text.matchAll(/^\s*([A-Za-z_]\w*)\s*=>/gm)) events.add(match[1]);
  return [...events];
}
