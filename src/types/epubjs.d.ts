declare module 'epubjs' {
  export interface RenditionLocation {
    start: {cfi: string; percentage?: number; displayed?: {page: number; total: number}};
    end: {cfi: string; percentage?: number};
    atStart?: boolean;
    atEnd?: boolean;
  }

  export interface Rendition {
    display(target?: string): Promise<unknown>;
    prev(): Promise<unknown>;
    next(): Promise<unknown>;
    resize(width: number, height: number): void;
    spread(mode: string): void;
    destroy(): void;
    on(event: string, handler: (...args: unknown[]) => void): void;
    off(event: string, handler: (...args: unknown[]) => void): void;
    themes: {
      register(name: string, rules: Record<string, unknown>): void;
      select(name: string): void;
      fontSize(size: string): void;
      font(family: string): void;
    };
  }

  export interface NavItem {
    id?: string;
    href: string;
    label: string;
    subitems?: NavItem[];
  }

  export interface Book {
    renderTo(element: HTMLElement, options?: Record<string, unknown>): Rendition;
    destroy(): void;
    ready: Promise<unknown>;
    loaded: {
      navigation: Promise<{toc: NavItem[]}>;
      metadata: Promise<{title?: string; creator?: string}>;
    };
    locations: {
      generate(chars: number): Promise<string[]>;
      percentageFromCfi(cfi: string): number;
      cfiFromPercentage(percentage: number): string;
      length(): number;
    };
  }

  export default function ePub(data: ArrayBuffer | string, options?: Record<string, unknown>): Book;
}
