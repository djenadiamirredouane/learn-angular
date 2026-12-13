import { Injectable, computed, effect, signal } from '@angular/core';
import { SECTIONS } from './content';

interface SectionProgress {
  /** index of chosen answers per question */
  quiz?: Record<number, number[]>;
  quizDone?: boolean;
  exerciseDone?: boolean;
}

const KEY = 'learn-angular.progress.v1';
const CODE_KEY = (id: string) => `learn-angular.code.${id}`;

function load(): Record<string, SectionProgress> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}

/** Local progress, persisted in localStorage. */
@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly state = signal<Record<string, SectionProgress>>(load());

  readonly doneCount = computed(
    () => SECTIONS.filter((s) => this.isSectionDone(s.section.id, s.section.exercise != null)).length,
  );
  readonly total = SECTIONS.length;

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

  loadCode(id: string): string | null {
    try {
      return localStorage.getItem(CODE_KEY(id));
    } catch {
      return null;
    }
  }

  saveCode(id: string, code: string | null) {
    try {
      if (code == null) localStorage.removeItem(CODE_KEY(id));
      else localStorage.setItem(CODE_KEY(id), code);
    } catch {
      /* ignore */
    }
  }

  resetAll() {
    this.state.set({});
    try {
      for (const s of SECTIONS) localStorage.removeItem(CODE_KEY(s.section.id));
    } catch {
      /* ignore */
    }
  }
}
