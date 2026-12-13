import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SECTIONS, findSection } from '../content';
import { ExercisePanel } from '../exercise/exercise-panel';
import { MarkdownPipe } from '../markdown';
import { ProgressService } from '../progress.service';
import { Quiz } from '../quiz/quiz';

type Tab = 'exercise' | 'quiz';

@Component({
  selector: 'app-lesson-page',
  imports: [RouterLink, MarkdownPipe, ExercisePanel, Quiz],
  templateUrl: './lesson-page.html',
  styleUrl: './lesson-page.css',
})
export class LessonPage {
  /** route param */
  readonly id = input.required<string>();

  protected readonly progress = inject(ProgressService);
  protected readonly ref = computed(() => findSection(this.id()));
  protected readonly prev = computed(() => {
    const r = this.ref();
    return r ? SECTIONS[r.globalIndex - 1] : undefined;
  });
  protected readonly next = computed(() => {
    const r = this.ref();
    return r ? SECTIONS[r.globalIndex + 1] : undefined;
  });

  protected readonly tab = signal<Tab>('exercise');
  protected readonly status = computed(() => {
    const r = this.ref();
    return r ? this.progress.get(r.section.id) : {};
  });

  constructor() {
    // new section → back to the top, exercise tab first (quiz if there is no exercise)
    effect(() => {
      const r = this.ref();
      this.tab.set(r?.section.exercise ? 'exercise' : 'quiz');
      document.querySelector('.lesson-scroll')?.scrollTo({ top: 0 });
      if (r) document.title = `${r.section.title} · Learn Angular`;
    });
  }
}
