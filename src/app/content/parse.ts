/**
 * Parses a section file (src/content/**\/*.md).
 *
 * Format:
 *   # Titre de la section
 *   ...mini cours en markdown...
 *
 *   === quiz ===
 *   ? Question (markdown, peut tenir sur plusieurs lignes)
 *   - [ ] mauvaise réponse
 *   - [x] bonne réponse          (plusieurs [x] = question à choix multiples)
 *   > Explication affichée après la réponse
 *
 *   === exercise: Titre de l'exercice ===
 *   consignes en markdown
 *   === starter ===      bloc ```ts``` : code de départ
 *   === solution ===     bloc ```ts``` : solution
 *   === tests ===        bloc ```js``` : async ({ test, expect, mount, mod, lib, sleep }) => { ... }
 *   === preview: NomDuComposant ===   (optionnel) composant affiché dans l'aperçu
 *   === preview: NomDuComposant {"label":"Démo"} ===   … avec des inputs (JSON)
 *   === hints ===        (optionnel) une indication par puce "- "
 *
 * Kept free of TypeScript-only runtime syntax so Node can import it with type stripping
 * (scripts/check-exercises.mjs).
 */

export interface QuizQuestion {
  question: string;
  options: string[];
  answers: number[];
  explanation: string;
}

export interface Exercise {
  title: string;
  instructions: string;
  starter: string;
  solution: string;
  tests: string;
  preview?: string;
  previewInputs?: Record<string, unknown>;
  hints: string[];
}

export interface Section {
  id: string;
  title: string;
  lesson: string;
  quiz: QuizQuestion[];
  exercise?: Exercise;
}

const MARKER = /^===\s*([a-z]+)(?:\s*:\s*(.*?))?\s*===\s*$/;

function codeBlock(text: string): string {
  const m = text.match(/```[a-z]*\r?\n([\s\S]*?)\r?\n```/);
  return (m ? m[1] : text).replace(/\s+$/, '') + '\n';
}

function parseQuiz(text: string): QuizQuestion[] {
  const questions: QuizQuestion[] = [];
  let current: QuizQuestion | undefined;
  let inQuestion = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (line.startsWith('? ')) {
      current = { question: line.slice(2), options: [], answers: [], explanation: '' };
      questions.push(current);
      inQuestion = true;
      continue;
    }
    if (!current) continue;
    const opt = line.match(/^- \[( |x)\] (.*)$/);
    if (opt) {
      inQuestion = false;
      if (opt[1] === 'x') current.answers.push(current.options.length);
      current.options.push(opt[2]);
      continue;
    }
    if (line.startsWith('>')) {
      inQuestion = false;
      current.explanation += (current.explanation ? '\n' : '') + line.replace(/^>\s?/, '');
      continue;
    }
    if (inQuestion) current.question += '\n' + raw;
  }
  for (const q of questions) {
    q.question = q.question.trim();
    if (!q.answers.length) throw new Error(`Question sans bonne réponse : ${q.question}`);
  }
  return questions;
}

export function parseSection(id: string, source: string): Section {
  const parts: { kind: string; arg?: string; body: string[] }[] = [{ kind: 'lesson', body: [] }];
  let inFence = false;
  for (const line of source.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) inFence = !inFence;
    const m = !inFence ? line.match(MARKER) : null;
    if (m) parts.push({ kind: m[1], arg: m[2], body: [] });
    else parts[parts.length - 1].body.push(line);
  }

  let lesson = parts[0].body.join('\n').trim();
  let title = id;
  const h1 = lesson.match(/^#\s+(.+)\r?\n?/);
  if (h1) {
    title = h1[1].trim();
    lesson = lesson.slice(h1[0].length).trim();
  }

  const section: Section = { id, title, lesson, quiz: [] };
  for (const p of parts.slice(1)) {
    const body = p.body.join('\n').trim();
    switch (p.kind) {
      case 'quiz':
        section.quiz = parseQuiz(body);
        break;
      case 'exercise':
        section.exercise = {
          title: p.arg || 'Exercice',
          instructions: body,
          starter: '',
          solution: '',
          tests: '',
          hints: [],
        };
        break;
      default: {
        const ex = section.exercise;
        if (!ex) throw new Error(`[${id}] bloc "${p.kind}" avant "=== exercise ==="`);
        if (p.kind === 'starter') ex.starter = codeBlock(body);
        else if (p.kind === 'solution') ex.solution = codeBlock(body);
        else if (p.kind === 'tests') ex.tests = codeBlock(body);
        else if (p.kind === 'preview') {
          const m = (p.arg ?? '').match(/^(\w+)\s*(\{.*\})?$/);
          if (!m) throw new Error(`[${id}] preview invalide : ${p.arg}`);
          ex.preview = m[1];
          if (m[2]) ex.previewInputs = JSON.parse(m[2]);
        }
        else if (p.kind === 'hints')
          ex.hints = body
            .split(/\r?\n/)
            .filter((l) => l.startsWith('- '))
            .map((l) => l.slice(2));
        else throw new Error(`[${id}] bloc inconnu "${p.kind}"`);
      }
    }
  }
  return section;
}
