import { Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { I18n, Lang } from '../i18n';

export interface TestResult {
  name: string;
  ok: boolean;
  error?: string;
}

export interface RunResult {
  results: TestResult[];
  fatal?: string;
  logs: { level: 'log' | 'warn' | 'error'; text: string }[];
  hasPreview: boolean;
}

export interface RunRequest {
  code: string;
  tests: string;
  preview?: string;
  previewInputs?: Record<string, unknown>;
  lang?: Lang;
}

/**
 * The exercise sandbox: an iframe (public/runner) running a real Angular runtime in JIT mode.
 * It also renders the live preview of the component.
 */
@Component({
  selector: 'app-sandbox',
  template: `<iframe #frame src="runner/index.html" [title]="i18n.t().preview"></iframe>`,
  styles: `
    :host { display: block; }
    iframe { display: block; width: 100%; height: 100%; border: 0; background: white; }
  `,
})
export class Sandbox {
  private readonly frame = viewChild.required<ElementRef<HTMLIFrameElement>>('frame');
  protected readonly i18n = inject(I18n);
  readonly ready = signal(false);

  private nextId = 1;
  private readonly pending = new Map<number, (r: RunResult) => void>();
  private readyWaiters: (() => void)[] = [];

  constructor() {
    const onMessage = (ev: MessageEvent) => {
      if (ev.source !== this.frame().nativeElement.contentWindow) return;
      const data = ev.data;
      if (data?.type === 'ready') {
        this.ready.set(true);
        this.readyWaiters.splice(0).forEach((w) => w());
      } else if (data?.type === 'result') {
        this.pending.get(data.id)?.(data as RunResult);
        this.pending.delete(data.id);
      }
    };
    window.addEventListener('message', onMessage);
    inject(DestroyRef).onDestroy(() => window.removeEventListener('message', onMessage));
  }

  private whenReady(): Promise<void> {
    return this.ready() ? Promise.resolve() : new Promise((r) => this.readyWaiters.push(r));
  }

  async run(req: RunRequest): Promise<RunResult> {
    await this.whenReady();
    const id = this.nextId++;
    return new Promise<RunResult>((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        resolve({
          results: [],
          fatal: this.i18n.t().timeout,
          logs: [],
          hasPreview: false,
        });
      }, 60_000);
      this.pending.set(id, (r) => {
        clearTimeout(timer);
        resolve(r);
      });
      this.frame().nativeElement.contentWindow!.postMessage({ type: 'run', id, lang: this.i18n.lang(), ...req }, '*');
    });
  }
}
