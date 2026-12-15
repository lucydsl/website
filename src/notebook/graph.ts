// A machine's state diagram, drawn from the graph the runner finds by
// trying the compiled machine (explore, in src/workbench/runner.js).
//
// It's an arc diagram: the states in a row, in the order the source has
// them, so a machine nested in a state is a run of neighbours, boxed and
// named after the state it's in. Transitions to the right arc over the
// row, transitions back arc under it, and an event that stays in its state
// (an assign, an action) is written in the state's box. Dashed arcs are
// guarded. The machine's current state is filled, and follows it as it
// runs. Arcs never cross a state, and a long row scrolls sideways.

export interface Edge {
  from: string;
  to: string;
  label: string;
  guarded: boolean;
}

export interface Graph {
  states: string[];
  initial: string;
  finals: string[];
  edges: Edge[];
}

const SVG = 'http://www.w3.org/2000/svg';
const CHAR = 7.2; // JetBrains Mono at 12px
const SMALL = 6; // at 10px
const NODE_H = 30;
const SELF_H = 14;
const GAP = 48;
const PAD = 8; // around a nested machine's box, per level

function svg<K extends keyof SVGElementTagNameMap>(tag: K, className: string, attrs: Record<string, string | number> = {}) {
  const node = document.createElementNS(SVG, tag);
  node.setAttribute('class', className);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  return node;
}

const leaf = (path: string) => path.split('.').at(-1)!;
const parents = (path: string) => path.split('.').slice(0, -1).map((_, i, parts) => parts.slice(0, i + 1).join('.'));

// A sentence for screen readers: the states, then each transition.
export function describeGraph(graph: Graph): string {
  const moves = graph.edges.map((edge) =>
    edge.from === edge.to
      ? `${edge.label} stays in ${edge.from}`
      : `${edge.label} goes from ${edge.from} to ${edge.to}${edge.guarded ? ' if its guard allows' : ''}`,
  );
  const finals = graph.finals.length ? ` Final: ${graph.finals.join(', ')}.` : '';
  return `State diagram. ${graph.states.length} states: ${graph.states.join(', ')}. Starts in ${graph.initial}.${finals} ${moves.join('; ')}.`;
}

export class Diagram {
  readonly element: SVGSVGElement;
  private nodes = new Map<string, SVGElement[]>();

  constructor(graph: Graph) {
    const { states } = graph;
    const finals = new Set(graph.finals);
    const selfs = new Map<string, string[]>();
    const moves: Edge[] = [];
    for (const edge of graph.edges) {
      if (edge.from === edge.to) selfs.set(edge.from, [...(selfs.get(edge.from) ?? []), edge.label]);
      else moves.push(edge);
    }

    // Lay out the row. Neighbours in different machines get room for the
    // boxes between them.
    const depth = (path: string) => path.split('.').length - 1;
    const maxDepth = Math.max(0, ...states.map(depth));
    const x = new Map<string, number>();
    const width = new Map<string, number>();
    let cursor = 24 + maxDepth * PAD;
    states.forEach((state, i) => {
      const self = selfs.get(state);
      const text = Math.max(leaf(state).length * CHAR, self ? (self.join(', ').length + 2) * SMALL : 0);
      const w = Math.max(56, Math.ceil(text) + 24);
      if (i > 0) {
        const before = parents(states[i - 1]);
        const here = parents(state);
        const shared = before.filter((path, level) => here[level] === path).length;
        cursor += GAP + (before.length - shared + here.length - shared) * PAD;
      }
      x.set(state, cursor);
      width.set(state, w);
      cursor += w;
    });
    const nodeHeight = (state: string) => NODE_H + (selfs.has(state) ? SELF_H : 0);
    const tallest = Math.max(NODE_H, ...states.map(nodeHeight));

    // The states' tops are at y = 0; the viewBox starts high enough for the
    // arcs over them.
    const top = 0;

    // Nested machines, as boxes around their states, outermost first.
    const groups = new Map<string, string[]>();
    for (const state of states) for (const path of parents(state)) groups.set(path, [...(groups.get(path) ?? []), state]);
    const order = [...groups.keys()].sort((a, b) => a.split('.').length - b.split('.').length);
    const boxes = new Map<string, { left: number; right: number; top: number; bottom: number }>();
    for (const path of order) {
      const members = groups.get(path)!;
      const inset = (maxDepth - path.split('.').length + 1) * PAD;
      boxes.set(path, {
        left: x.get(members[0])! - inset,
        right: x.get(members.at(-1)!)! + width.get(members.at(-1)!)! + inset,
        top: top - inset,
        bottom: top + tallest + inset,
      });
    }

    // A transition every state of a nested machine has, to somewhere
    // outside it, is the state's own (red's `timer => green`): one arc,
    // from the box.
    let edges = moves;
    for (const path of order) {
      const members = groups.get(path)!;
      const inside = (state: string) => members.includes(state);
      const shared = new Map<string, Edge[]>();
      for (const edge of edges) {
        if (!inside(edge.from) || inside(edge.to)) continue;
        const key = `${edge.label}\n${edge.to}\n${edge.guarded}`;
        shared.set(key, [...(shared.get(key) ?? []), edge]);
      }
      for (const group of shared.values()) {
        if (new Set(group.map((edge) => edge.from)).size !== members.length) continue;
        edges = edges.filter((edge) => !group.includes(edge));
        edges.push({ ...group[0], from: path });
      }
    }

    // Where an arc meets a state (or a box): its middle, its top and bottom.
    const place = (path: string) => {
      const box = boxes.get(path);
      if (box) return { middle: (box.left + box.right) / 2, top: box.top, bottom: box.bottom };
      return { middle: x.get(path)! + width.get(path)! / 2, top, bottom: top + nodeHeight(path) };
    };

    // Arcs: the further they go, the higher; arcs between the same two
    // places stack.
    const stacked = new Map<string, number>();
    const arcs = edges.map((edge) => {
      const a = place(edge.from);
      const b = place(edge.to);
      const forward = b.middle > a.middle;
      const pair = `${edge.from}\n${edge.to}`;
      const n = stacked.get(pair) ?? 0;
      stacked.set(pair, n + 1);
      const rise = 20 + Math.abs(b.middle - a.middle) * 0.14 + 16 * n;
      const from = a.middle + (forward ? 6 : -6);
      const to = b.middle + (forward ? -6 : 6);
      const yFrom = forward ? a.top : a.bottom;
      const yTo = forward ? b.top : b.bottom;
      const pull = (rise / 0.75) * (forward ? -1 : 1);
      // The curve's middle, where the label goes.
      const apex = (yFrom + yTo) / 2 + 0.75 * pull;
      return { edge, from, to, yFrom, yTo, pull, apex, labelY: forward ? apex - 5 : apex + 13 };
    });
    const highest = Math.min(top - maxDepth * PAD - 14, ...arcs.map((arc) => arc.labelY - 12));
    const lowest = Math.max(top + tallest + maxDepth * PAD + 4, ...arcs.map((arc) => arc.labelY + 4));
    const total = cursor + 16 + maxDepth * PAD;
    const height = Math.ceil(lowest - highest);

    const root = svg('svg', 'graph', { viewBox: `0 ${Math.floor(highest)} ${total} ${height}`, width: total, height, role: 'img' });
    root.setAttribute('aria-label', describeGraph(graph));
    const defs = svg('defs', 'graph__defs');
    const id = `graph-arrow-${Math.random().toString(36).slice(2, 8)}`;
    const marker = svg('marker', 'graph__marker', { id, viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' });
    marker.append(svg('path', 'graph__arrow', { d: 'M0,0 L8,4 L0,8 z' }));
    defs.append(marker);
    root.append(defs);

    for (const path of order) {
      const box = boxes.get(path)!;
      root.append(svg('rect', 'graph__group', { x: box.left, y: box.top, width: box.right - box.left, height: box.bottom - box.top, rx: 10 }));
    }

    for (const arc of arcs) {
      const path = svg('path', `graph__edge${arc.edge.guarded ? ' graph__edge--guarded' : ''}`, {
        d: `M${arc.from},${arc.yFrom} C${arc.from},${arc.yFrom + arc.pull} ${arc.to},${arc.yTo + arc.pull} ${arc.to},${arc.yTo}`,
        'marker-end': `url(#${id})`,
      });
      const label = svg('text', 'graph__label', { x: (arc.from + arc.to) / 2, y: arc.labelY, 'text-anchor': 'middle' });
      label.textContent = arc.edge.label;
      root.append(path, label);
    }

    // The boxes' names, on their bottom edges, over the arcs.
    for (const path of order) {
      const box = boxes.get(path)!;
      const name = svg('text', 'graph__group-name', { x: box.left + 8, y: box.bottom + 4 });
      name.textContent = leaf(path);
      root.append(name);
    }

    // The states.
    for (const state of states) {
      const g = svg('g', 'graph__state');
      const left = x.get(state)!;
      const w = width.get(state)!;
      const h = nodeHeight(state);
      const box = svg('rect', 'graph__box', { x: left, y: top, width: w, height: h, rx: 6 });
      g.append(box);
      const lit: SVGElement[] = [box];
      if (finals.has(state)) {
        const ring = svg('rect', 'graph__final', { x: left + 3, y: top + 3, width: w - 6, height: h - 6, rx: 4 });
        g.append(ring);
        lit.push(ring);
      }
      const name = svg('text', 'graph__name', { x: left + w / 2, y: top + 19, 'text-anchor': 'middle' });
      name.textContent = leaf(state);
      g.append(name);
      lit.push(name);
      const self = selfs.get(state);
      if (self) {
        const note = svg('text', 'graph__self', { x: left + w / 2, y: top + 19 + SELF_H, 'text-anchor': 'middle' });
        note.textContent = `↻ ${self.join(', ')}`;
        g.append(note);
        lit.push(note);
      }
      if (state === graph.initial) {
        const cy = top + NODE_H / 2;
        g.append(
          svg('circle', 'graph__start', { cx: left - 16, cy, r: 4 }),
          svg('path', 'graph__edge', { d: `M${left - 12},${cy} L${left - 1},${cy}`, 'marker-end': `url(#${id})` }),
        );
      }
      this.nodes.set(state, lit);
      root.append(g);
    }
    this.element = root;
  }

  // Fill the state the machine is in ('red.walk', or 'red' for a state
  // whose machine has no states of its own here).
  current(state: string | undefined) {
    for (const [path, parts] of this.nodes) {
      for (const part of parts) {
        const base = part.getAttribute('class')!.split(' ')[0];
        part.setAttribute('class', path === state ? `${base} ${base}--current` : base);
      }
    }
  }
}
