import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { CHAPTERS, Section, findSection } from '../content';
import { ProgressService } from '../progress.service';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar {
  protected readonly chapters = CHAPTERS;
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
    return findSection(id)?.chapter.id;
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
    if (confirm('Effacer toute ta progression et ton code sauvegardé ?')) this.progress.resetAll();
  }
}
