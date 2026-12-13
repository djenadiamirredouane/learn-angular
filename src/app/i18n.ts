import { Injectable, computed, effect, signal } from '@angular/core';

export type Lang = 'en' | 'fr';
export const LANGS: Lang[] = ['en', 'fr'];

const KEY = 'learn-angular.lang';

const STRINGS = {
  en: {
    tagline: 'lessons · quizzes · exercises',
    progress: 'Progress',
    resetProgress: 'Reset progress',
    resetProgressConfirm: 'Erase all your progress and saved code?',
    statusDone: 'Done',
    statusPartial: 'In progress',
    statusTodo: 'To do',
    chapter: 'Chapter',
    previous: '← Previous',
    next: 'Next →',
    notFound: 'Section not found',
    backToStart: 'Back to the start',
    tabExercise: 'Exercise',
    tabQuiz: 'Quiz',
    passed: 'passed',
    menu: 'Chapters',
    language: 'Language',
    // exercise
    exercise: 'Exercise',
    validated: '✓ passed',
    runTests: '▶ Run tests',
    running: 'Running…',
    shortcut: 'Ctrl + Enter',
    hint: '💡 Hint',
    solution: 'Solution',
    hideSolution: 'Hide solution',
    resetTitle: 'Back to the starter code',
    resetConfirm: 'Restore the starter code? Your changes will be lost.',
    useSolutionConfirm: 'Replace your code with the solution?',
    copyToEditor: 'Copy to the editor',
    codeFails: "✗ The code doesn't run",
    allPass: '✓ Well done, all tests pass!',
    testsPass: (p: number, t: number) => `${p}/${t} tests pass`,
    preview: 'Preview',
    interactive: '(interactive)',
    console: 'Console',
    timeout:
      "Timed out: the code never gives control back (infinite loop?). Reload the page if the preview is stuck.",
    // quiz
    quiz: 'Quiz',
    score: (c: number, t: number) => `${c}/${t} correct`,
    restart: 'Start over',
    quizPassed: '✓ Quiz passed!',
    quizAlmost: 'Almost! Start over to fix the questions you missed.',
    multiple: 'Several answers possible',
    validate: 'Submit',
    correct: 'Correct.',
    wrong: 'Wrong.',
  },
  fr: {
    tagline: 'cours · QCM · exercices',
    progress: 'Progression',
    resetProgress: 'Réinitialiser la progression',
    resetProgressConfirm: 'Effacer toute ta progression et ton code sauvegardé ?',
    statusDone: 'Terminé',
    statusPartial: 'En cours',
    statusTodo: 'À faire',
    chapter: 'Chapitre',
    previous: '← Précédent',
    next: 'Suivant →',
    notFound: 'Section introuvable',
    backToStart: 'Retour au début',
    tabExercise: 'Exercice',
    tabQuiz: 'QCM',
    passed: 'validé',
    menu: 'Chapitres',
    language: 'Langue',
    exercise: 'Exercice',
    validated: '✓ validé',
    runTests: '▶ Lancer les tests',
    running: 'Exécution…',
    shortcut: 'Ctrl + Entrée',
    hint: '💡 Indice',
    solution: 'Solution',
    hideSolution: 'Masquer la solution',
    resetTitle: 'Revenir au code de départ',
    resetConfirm: 'Remettre le code de départ ? Tes modifications seront perdues.',
    useSolutionConfirm: 'Remplacer ton code par la solution ?',
    copyToEditor: "Copier dans l'éditeur",
    codeFails: "✗ Le code ne s'exécute pas",
    allPass: '✓ Bravo, tous les tests passent !',
    testsPass: (p: number, t: number) => `${p}/${t} tests passent`,
    preview: 'Aperçu',
    interactive: '(interactif)',
    console: 'Console',
    timeout:
      "Délai dépassé : le code ne rend pas la main (boucle infinie ?). Recharge la page si l'aperçu est bloqué.",
    quiz: 'QCM',
    score: (c: number, t: number) => `${c}/${t} bonnes réponses`,
    restart: 'Recommencer',
    quizPassed: '✓ QCM réussi !',
    quizAlmost: 'Presque ! Recommence pour corriger les questions ratées.',
    multiple: 'Plusieurs réponses possibles',
    validate: 'Valider',
    correct: 'Correct.',
    wrong: 'Raté.',
  },
} satisfies Record<Lang, Record<string, unknown>>;

export type Strings = (typeof STRINGS)['en'];

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'en' || saved === 'fr') return saved;
  } catch {
    /* storage blocked */
  }
  return 'en';
}

/** Current UI/content language. English by default, the choice is remembered. */
@Injectable({ providedIn: 'root' })
export class I18n {
  readonly lang = signal<Lang>(initialLang());
  readonly t = computed<Strings>(() => STRINGS[this.lang()]);

  constructor() {
    effect(() => {
      const lang = this.lang();
      document.documentElement.lang = lang;
      try {
        localStorage.setItem(KEY, lang);
      } catch {
        /* ignore */
      }
    });
  }
}
