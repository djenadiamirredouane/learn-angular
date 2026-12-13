import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import { EditorView, basicSetup } from 'codemirror';
import { keymap } from '@codemirror/view';
import { EditorState, Compartment } from '@codemirror/state';
import { indentWithTab } from '@codemirror/commands';
import { javascript } from '@codemirror/lang-javascript';
import { oneDark } from '@codemirror/theme-one-dark';

/** Thin CodeMirror 6 wrapper: two-way `value`, read-only mode, Ctrl/Cmd+Enter → `run`. */
@Component({
  selector: 'app-code-editor',
  template: `<div #host class="host"></div>`,
  styles: `
    :host { display: block; min-height: 0; }
    .host { height: 100%; }
    .host ::ng-deep .cm-editor { height: 100%; font-size: 13px; }
    .host ::ng-deep .cm-scroller { font-family: var(--font-mono); line-height: 1.55; }
    .host ::ng-deep .cm-editor.cm-focused { outline: none; }
  `,
})
export class CodeEditor {
  readonly value = model('');
  readonly readOnly = input(false);
  readonly run = output<void>();

  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  private view?: EditorView;
  private readonly readOnlyConf = new Compartment();

  constructor() {
    afterNextRender(() => {
      this.view = new EditorView({
        parent: this.host().nativeElement,
        state: EditorState.create({
          doc: this.value(),
          extensions: [
            keymap.of([
              {
                key: 'Mod-Enter',
                run: () => {
                  this.run.emit();
                  return true;
                },
              },
              { key: 'Mod-s', run: () => (this.run.emit(), true) },
              indentWithTab,
            ]),
            basicSetup,
            javascript({ typescript: true }),
            oneDark,
            EditorState.tabSize.of(2),
            this.readOnlyConf.of(EditorState.readOnly.of(this.readOnly())),
            EditorView.updateListener.of((u) => {
              if (u.docChanged) this.value.set(u.state.doc.toString());
            }),
          ],
        }),
      });
    });

    // external changes (reset, solution) → editor
    effect(() => {
      const v = this.value();
      const view = this.view;
      if (view && view.state.doc.toString() !== v) {
        view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: v } });
      }
    });

    effect(() => {
      const ro = this.readOnly();
      this.view?.dispatch({ effects: this.readOnlyConf.reconfigure(EditorState.readOnly.of(ro)) });
    });

    inject(DestroyRef).onDestroy(() => this.view?.destroy());
  }

  focus() {
    this.view?.focus();
  }
}
