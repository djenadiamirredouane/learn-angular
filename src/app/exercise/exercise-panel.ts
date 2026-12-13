import { Component, OnInit, computed, inject, input, signal, viewChild } from '@angular/core';
import { Exercise } from '../content';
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

  private readonly progress = inject(ProgressService);
  private readonly sandbox = viewChild.required(Sandbox);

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
    this.code.set(this.progress.loadCode(this.sectionId()) ?? this.exercise().starter);
  }

  onCodeChange(value: string) {
    this.code.set(value);
    this.progress.saveCode(this.sectionId(), value === this.exercise().starter ? null : value);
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
    if (this.modified() && !confirm('Remettre le code de départ ? Tes modifications seront perdues.')) return;
    this.onCodeChange(this.exercise().starter);
    this.result.set(null);
  }

  useSolution() {
    if (this.modified() && !confirm("Remplacer ton code par la solution ?")) return;
    this.onCodeChange(this.exercise().solution);
    this.showSolution.set(false);
  }
}
