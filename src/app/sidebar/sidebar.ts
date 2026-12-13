import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { CONTENT, Section, findSection } from '../content';
import { I18n, LANGS } from '../i18n';
import { ProgressService } from '../progress.service';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar {
  protected readonly i18n = inject(I18n);
  protected readonly langs = LANGS;
  protected readonly chapters = computed(() => CONTENT[this.i18n.lang()].chapters);
  protected readonly progress = inject(ProgressService);
  private readonly router = inject(Router);

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );
  private readonly currentChapter = computed(() => {
    const id = this.currentUrl().split('/').pop()?.split('?')[0] ?? '';
    return findSection(this.i18n.lang(), id)?.chapter.id;
  });

  /** chapters explicitly toggled by the user (open/closed); otherwise only the current one is open */
  private readonly toggled = signal<Record<string, boolean>>({});

  protected readonly percent = computed(() =>
    Math.round((this.progress.doneCount() / this.progress.total) * 100),
  );

  isOpen(chapterId: string): boolean {
    return this.toggled()[chapterId] ?? chapterId === this.currentChapter();
  }

  toggle(chapterId: string) {
    this.toggled.update((t) => ({ ...t, [chapterId]: !this.isOpen(chapterId) }));
  }

  state(section: Section): 'done' | 'partial' | 'todo' {
    if (this.progress.isSectionDone(section.id, !!section.exercise)) return 'done';
    const p = this.progress.get(section.id);
    return p.quizDone || p.exerciseDone || Object.keys(p.quiz ?? {}).length ? 'partial' : 'todo';
  }

  chapterDone(sections: Section[]): number {
    return sections.filter((s) => this.state(s) === 'done').length;
  }

  resetProgress() {
    if (confirm(this.i18n.t().resetProgressConfirm)) this.progress.resetAll();
  }
}
