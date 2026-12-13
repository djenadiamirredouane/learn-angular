import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CONTENT, findSection } from '../content';
import { ExercisePanel } from '../exercise/exercise-panel';
import { I18n } from '../i18n';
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

  protected readonly i18n = inject(I18n);
  protected readonly progress = inject(ProgressService);
  protected readonly ref = computed(() => findSection(this.i18n.lang(), this.id()));
  protected readonly prev = computed(() => {
    const r = this.ref();
    return r ? CONTENT[this.i18n.lang()].sections[r.globalIndex - 1] : undefined;
  });
  protected readonly next = computed(() => {
    const r = this.ref();
    return r ? CONTENT[this.i18n.lang()].sections[r.globalIndex + 1] : undefined;
  });

  protected readonly tab = signal<Tab>('exercise');
  protected readonly status = computed(() => {
    const r = this.ref();
    return r ? this.progress.get(r.section.id) : {};
  });

  constructor() {
    // new section → back to the top, exercise tab first (quiz if there is no exercise)
    effect(() => {
      const r = findSection(this.i18n.lang(), this.id());
      this.tab.set(r?.section.exercise ? 'exercise' : 'quiz');
      document.querySelector('.lesson-scroll')?.scrollTo({ top: 0 });
    });
    effect(() => {
      const r = this.ref();
      if (r) document.title = `${r.section.title} · Learn Angular`;
    });
  }
}
