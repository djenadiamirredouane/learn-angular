import { Component, computed, inject, input, signal } from '@angular/core';
import { QuizQuestion } from '../content';
import { I18n } from '../i18n';
import { MarkdownPipe } from '../markdown';
import { ProgressService } from '../progress.service';

const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every((x) => b.includes(x));

@Component({
  selector: 'app-quiz',
  imports: [MarkdownPipe],
  template: `
    @let t = i18n.t();
    <header class="quiz-head">
      <div>
        <span class="kicker">{{ t.quiz }}</span>
        <span class="score">{{ t.score(correctCount(), questions().length) }}</span>
      </div>
      @if (answeredCount()) {
        <button class="btn ghost small" (click)="restart()">{{ t.restart }}</button>
      }
    </header>

    @if (allCorrect()) {
      <p class="banner ok">{{ t.quizPassed }}</p>
    } @else if (answeredCount() === questions().length) {
      <p class="banner ko">{{ t.quizAlmost }}</p>
    }

    <ol class="questions">
      @for (q of questions(); track $index; let qi = $index) {
        @let answered = answers()[qi];
        @let multi = q.answers.length > 1;
        <li class="question" [class.answered]="!!answered">
          <div class="q-text prose" [innerHTML]="q.question | md"></div>
          @if (multi) {
            <p class="multi">{{ t.multiple }}</p>
          }
          <div class="options">
            @for (opt of q.options; track $index; let oi = $index) {
              @let picked = isPicked(qi, oi);
              <button
                class="option"
                [class.picked]="picked"
                [class.right]="!!answered && q.answers.includes(oi)"
                [class.wrong]="!!answered && picked && !q.answers.includes(oi)"
                [disabled]="!!answered"
                [attr.aria-pressed]="picked"
                (click)="pick(qi, oi, multi)"
              >
                <span class="box" [class.round]="!multi" aria-hidden="true"></span>
                <span [innerHTML]="opt | md: 'inline'"></span>
              </button>
            }
          </div>
          @if (multi && !answered) {
            <button class="btn small" [disabled]="!(drafts()[qi]?.length)" (click)="validate(qi)">{{ t.validate }}</button>
          }
          @if (answered) {
            <div class="feedback" [class.ok]="isCorrect(qi)" [class.ko]="!isCorrect(qi)">
              <strong>{{ isCorrect(qi) ? t.correct : t.wrong }}</strong>&nbsp;
              @if (q.explanation) {
                <span [innerHTML]="q.explanation | md: 'inline'"></span>
              }
            </div>
          }
        </li>
      }
    </ol>
  `,
  styleUrl: './quiz.css',
})
export class Quiz {
  readonly sectionId = input.required<string>();
  readonly questions = input.required<QuizQuestion[]>();

  protected readonly i18n = inject(I18n);
  private readonly progress = inject(ProgressService);

  /** answers validated, persisted */
  readonly answers = computed(() => this.progress.get(this.sectionId()).quiz ?? {});
  /** multi-choice selections not yet validated */
  readonly drafts = signal<Record<number, number[]>>({});

  readonly answeredCount = computed(() => Object.keys(this.answers()).length);
  readonly correctCount = computed(
    () => this.questions().filter((_, i) => this.isCorrect(i)).length,
  );
  readonly allCorrect = computed(() => this.correctCount() === this.questions().length);

  isCorrect(qi: number): boolean {
    const a = this.answers()[qi];
    return !!a && sameSet(a, this.questions()[qi].answers);
  }

  isPicked(qi: number, oi: number): boolean {
    return (this.answers()[qi] ?? this.drafts()[qi] ?? []).includes(oi);
  }

  pick(qi: number, oi: number, multi: boolean) {
    if (!multi) {
      this.save(qi, [oi]);
      return;
    }
    this.drafts.update((d) => {
      const cur = d[qi] ?? [];
      return { ...d, [qi]: cur.includes(oi) ? cur.filter((x) => x !== oi) : [...cur, oi] };
    });
  }

  validate(qi: number) {
    this.save(qi, this.drafts()[qi] ?? []);
  }

  private save(qi: number, answer: number[]) {
    const all = { ...this.answers(), [qi]: answer };
    const done = this.questions().every((q, i) => all[i] && sameSet(all[i], q.answers));
    this.progress.saveQuizAnswer(this.sectionId(), qi, answer, done);
  }

  restart() {
    this.drafts.set({});
    this.progress.resetQuiz(this.sectionId());
  }
}
