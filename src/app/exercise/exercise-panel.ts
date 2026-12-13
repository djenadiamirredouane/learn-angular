import { Component, OnInit, computed, inject, input, signal, viewChild } from '@angular/core';
import { Exercise } from '../content';
import { I18n } from '../i18n';
import { MarkdownPipe } from '../markdown';
import { ProgressService } from '../progress.service';
import { CodeEditor } from './code-editor';
import { RunResult, Sandbox } from './sandbox';

@Component({
  selector: 'app-exercise-panel',
  imports: [CodeEditor, Sandbox, MarkdownPipe],
  templateUrl: './exercise-panel.html',
  styleUrl: './exercise-panel.css',
})
export class ExercisePanel implements OnInit {
  readonly sectionId = input.required<string>();
  readonly exercise = input.required<Exercise>();

  protected readonly i18n = inject(I18n);
  private readonly progress = inject(ProgressService);
  private readonly sandbox = viewChild.required(Sandbox);
  /** language this panel was created for (the panel is recreated when the language changes) */
  private readonly lang = this.i18n.lang();

  readonly code = signal('');
  readonly running = signal(false);
  readonly result = signal<RunResult | null>(null);
  readonly hintsShown = signal(0);
  readonly showSolution = signal(false);
  readonly instructionsOpen = signal(true);

  readonly done = computed(() => this.progress.get(this.sectionId()).exerciseDone ?? false);
  readonly passed = computed(() => this.result()?.results.filter((r) => r.ok).length ?? 0);
  readonly total = computed(() => this.result()?.results.length ?? 0);
  readonly success = computed(() => {
    const r = this.result();
    return !!r && !r.fatal && r.results.length > 0 && r.results.every((t) => t.ok);
  });
  readonly modified = computed(() => this.code() !== this.exercise().starter);

  ngOnInit() {
    this.code.set(this.progress.loadCode(this.lang, this.sectionId()) ?? this.exercise().starter);
  }

  onCodeChange(value: string) {
    this.code.set(value);
    this.progress.saveCode(this.lang, this.sectionId(), value === this.exercise().starter ? null : value);
  }

  async run() {
    if (this.running()) return;
    this.running.set(true);
    try {
      const ex = this.exercise();
      const r = await this.sandbox().run({
        code: this.code(),
        tests: ex.tests,
        preview: ex.preview,
        previewInputs: ex.previewInputs,
      });
      this.result.set(r);
      if (this.success()) this.progress.markExerciseDone(this.sectionId());
    } finally {
      this.running.set(false);
    }
  }

  reset() {
    if (this.modified() && !confirm(this.i18n.t().resetConfirm)) return;
    this.onCodeChange(this.exercise().starter);
    this.result.set(null);
  }

  useSolution() {
    if (this.modified() && !confirm(this.i18n.t().useSolutionConfirm)) return;
    this.onCodeChange(this.exercise().solution);
    this.showSolution.set(false);
  }
}
