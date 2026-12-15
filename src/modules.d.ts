declare module 'uslug' {
  export default function uslug(text: string): string;
}

declare module '@lucy/prism' {
  import type Prism from 'prismjs';
  export function lucy(prism: typeof Prism): void;
  export function lucyTemplate(prism: typeof Prism): void;
}

// @lucy/liblucy's exports map has no "types" condition, so TypeScript can't
// find its liblucy.d.ts. The part of it the workbench uses:
declare module '@lucy/liblucy' {
  export interface Diagnostic {
    severity: 'error' | 'warning';
    message: string;
    line: number;
    column: number;
    text: string;
  }
  export interface CompileOptions {
    format?: 'js' | 'ts';
    target?: 'dom' | 'ssr';
    hydrate?: boolean;
    print?: boolean;
  }
  export const ready: Promise<void>;
  export function compile(source: string, filename: string, options?: CompileOptions & { format?: 'js' }): { js: string; dts: string; warnings: Diagnostic[] };
  export function compile(source: string, filename: string, options: CompileOptions & { format: 'ts' }): { ts: string; warnings: Diagnostic[] };
}
