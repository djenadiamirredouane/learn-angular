import { Injectable, computed, effect, signal } from '@angular/core';
import { SECTION_IDS } from './content';
import { LANGS, Lang } from './i18n';

interface SectionProgress {
  /** index of chosen answers per question (same question order in every language) */
  quiz?: Record<number, number[]>;
  quizDone?: boolean;
  exerciseDone?: boolean;
}

const KEY = 'learn-angular.progress.v1';
const CODE_KEY = (lang: Lang, id: string) => `learn-angular.code.${lang}.${id}`;

function load(): Record<string, SectionProgress> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}

/** Local progress, persisted in localStorage and shared between languages. */
@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly state = signal<Record<string, SectionProgress>>(load());

  readonly doneCount = computed(() => SECTION_IDS.filter((s) => this.isSectionDone(s.id, s.hasExercise)).length);
  readonly total = SECTION_IDS.length;

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(this.state()));
      } catch {
        /* storage full or blocked: progress is kept in memory only */
      }
    });
  }

  get(id: string): SectionProgress {
    return this.state()[id] ?? {};
  }

  private patch(id: string, change: Partial<SectionProgress>) {
    this.state.update((s) => ({ ...s, [id]: { ...s[id], ...change } }));
  }

  saveQuizAnswer(id: string, question: number, answer: number[], quizDone: boolean) {
    this.patch(id, { quiz: { ...this.get(id).quiz, [question]: answer }, quizDone });
  }

  resetQuiz(id: string) {
    this.patch(id, { quiz: {}, quizDone: false });
  }

  markExerciseDone(id: string) {
    if (!this.get(id).exerciseDone) this.patch(id, { exerciseDone: true });
  }

  isSectionDone(id: string, hasExercise: boolean): boolean {
    const p = this.state()[id];
    return !!p?.quizDone && (!hasExercise || !!p.exerciseDone);
  }

  /** Draft code is kept per language: starter code differs (texts expected by the tests). */
  loadCode(lang: Lang, id: string): string | null {
    try {
      return localStorage.getItem(CODE_KEY(lang, id));
    } catch {
      return null;
    }
  }

  saveCode(lang: Lang, id: string, code: string | null) {
    try {
      if (code == null) localStorage.removeItem(CODE_KEY(lang, id));
      else localStorage.setItem(CODE_KEY(lang, id), code);
    } catch {
      /* ignore */
    }
  }

  resetAll() {
    this.state.set({});
    try {
      for (const s of SECTION_IDS) for (const lang of LANGS) localStorage.removeItem(CODE_KEY(lang, s.id));
    } catch {
      /* ignore */
    }
  }
}
