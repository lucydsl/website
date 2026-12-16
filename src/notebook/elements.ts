// Two custom elements the machines' views use for what a Lucy view can't
// show itself: HTML made by code (Lucy: home#18). A machine binds their
// attributes to its context, as it would any element's, and they draw.
//
//   <lucy-code lang="lucy|js|ts" code={source} label="…" class="…">
//     Prism-highlighted code, in a <pre> of its own. The server may render
//     the <pre> inside it already highlighted, marked data-highlighted
//     (src/notebook/render.ts), or as plain text; it's redrawn when `code`
//     changes. In a closed <details> it waits until the
//     details is opened. A <pre> the view gives keeps its classes, unless
//     there's a pre-class; `editor` is for the code under a textarea.
//
//   <lucy-diagram graph={json} current={state}>
//     A machine's state diagram (graph.ts), lit at its current state.
import { Diagram, type Graph } from './graph.ts';
import { codeHtml } from './kernel.ts';

const languages = { lucy: 'lucy', js: 'javascript', ts: 'typescript' } as const;
type Lang = keyof typeof languages;

// Made when defined, as the server, which imports this, has no HTMLElement.
const lucyCode = () => class LucyCode extends HTMLElement {
  static observedAttributes = ['code'];
  private drawn: string | null = null;
  private waiting = false;

  connectedCallback() {
    this.draw();
  }

  attributeChangedCallback() {
    if (this.isConnected) this.draw();
  }

  private draw() {
    const code = this.getAttribute('code') ?? '';
    // The first time, a <pre> the server highlighted is the code as it is.
    if (this.drawn === null && this.querySelector('pre[data-highlighted]')) this.drawn = code;
    if (code === this.drawn) return;
    const details = this.closest('details');
    if (details && !details.open) {
      if (!this.waiting) {
        this.waiting = true;
        details.addEventListener('toggle', () => {
          this.waiting = false;
          this.draw();
        }, { once: true });
      }
      return;
    }
    this.drawn = code;
    const lang = (this.getAttribute('lang') ?? 'lucy') as Lang;
    const name = languages[lang] ?? 'lucy';
    const preClass = this.getAttribute('pre-class');
    const given = this.querySelector('pre');
    const pre = given ?? document.createElement('pre');
    // A <pre> the view gives keeps its classes, unless pre-class says them.
    if (!given || preClass !== null) pre.className = `language-${name} ${preClass ?? ''}`.trim();
    const label = this.getAttribute('label');
    if (label) pre.dataset.label = label;
    const inner = pre.querySelector('code') ?? document.createElement('code');
    if (!given || preClass !== null) inner.className = `language-${name}`;
    inner.innerHTML = codeHtml(code, lang, this.hasAttribute('editor'));
    if (!inner.parentNode) pre.append(inner);
    if (!pre.parentNode) this.append(pre);
  }
};

const lucyDiagram = () => class LucyDiagram extends HTMLElement {
  static observedAttributes = ['graph', 'current'];
  private diagram?: Diagram;
  private drawn: string | null = null;

  connectedCallback() {
    this.draw();
  }

  attributeChangedCallback() {
    if (this.isConnected) this.draw();
  }

  private draw() {
    const graph = this.getAttribute('graph');
    if (graph !== this.drawn) {
      this.drawn = graph;
      this.diagram = graph ? new Diagram(JSON.parse(graph) as Graph) : undefined;
      this.replaceChildren(...(this.diagram ? [this.diagram.element] : []));
    }
    this.diagram?.current(this.getAttribute('current') ?? undefined);
  }
};

export function defineElements() {
  if (!customElements.get('lucy-code')) customElements.define('lucy-code', lucyCode());
  if (!customElements.get('lucy-diagram')) customElements.define('lucy-diagram', lucyDiagram());
}
