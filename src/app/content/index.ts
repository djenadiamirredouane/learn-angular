import { parseSection, Section } from './parse';

import c1s1 from '../../content/01-bases/01-premier-composant.md';
import c1s2 from '../../content/01-bases/02-bindings.md';
import c1s3 from '../../content/01-bases/03-control-flow.md';
import c2s1 from '../../content/02-signals/01-signal-computed.md';
import c2s2 from '../../content/02-signals/02-effect.md';
import c2s3 from '../../content/02-signals/03-linked-signal.md';
import c3s1 from '../../content/03-communication/01-input.md';
import c3s2 from '../../content/03-communication/02-output.md';
import c3s3 from '../../content/03-communication/03-model.md';
import c3s4 from '../../content/03-communication/04-ng-content.md';
import c4s1 from '../../content/04-services/01-services-inject.md';
import c4s2 from '../../content/04-services/02-providers.md';
import c5s1 from '../../content/05-directives-pipes/01-directives.md';
import c5s2 from '../../content/05-directives-pipes/02-pipes.md';
import c6s1 from '../../content/06-formulaires/01-reactive-forms.md';
import c6s2 from '../../content/06-formulaires/02-validateurs-formarray.md';
import c7s1 from '../../content/07-rxjs-http/01-observables.md';
import c7s2 from '../../content/07-rxjs-http/02-httpclient.md';
import c7s3 from '../../content/07-rxjs-http/03-signals-rxjs.md';
import c8s1 from '../../content/08-routing/01-routes.md';
import c8s2 from '../../content/08-routing/02-guards-lazy.md';
import c9s1 from '../../content/09-avance/01-cycle-de-vie.md';
import c9s2 from '../../content/09-avance/02-defer-onpush.md';

export type { Section, QuizQuestion, Exercise } from './parse';

export interface Chapter {
  id: string;
  title: string;
  sections: Section[];
}

/** Pour ajouter une section : crée le .md, importe-le ci-dessous. L'id devient l'URL. */
export const CHAPTERS: Chapter[] = [
  {
    id: 'bases',
    title: 'Les bases',
    sections: [
      parseSection('premier-composant', c1s1),
      parseSection('bindings', c1s2),
      parseSection('control-flow', c1s3),
    ],
  },
  {
    id: 'signals',
    title: 'Signals',
    sections: [
      parseSection('signal-computed', c2s1),
      parseSection('effect', c2s2),
      parseSection('linked-signal', c2s3),
    ],
  },
  {
    id: 'communication',
    title: 'Communication entre composants',
    sections: [
      parseSection('input', c3s1),
      parseSection('output', c3s2),
      parseSection('model', c3s3),
      parseSection('ng-content', c3s4),
    ],
  },
  {
    id: 'services',
    title: 'Services & injection',
    sections: [parseSection('services-inject', c4s1), parseSection('providers', c4s2)],
  },
  {
    id: 'directives-pipes',
    title: 'Directives & pipes',
    sections: [parseSection('directives', c5s1), parseSection('pipes', c5s2)],
  },
  {
    id: 'formulaires',
    title: 'Formulaires',
    sections: [parseSection('reactive-forms', c6s1), parseSection('validateurs-formarray', c6s2)],
  },
  {
    id: 'rxjs-http',
    title: 'RxJS & HTTP',
    sections: [
      parseSection('observables', c7s1),
      parseSection('httpclient', c7s2),
      parseSection('signals-rxjs', c7s3),
    ],
  },
  {
    id: 'routing',
    title: 'Routing',
    sections: [parseSection('routes', c8s1), parseSection('guards-lazy', c8s2)],
  },
  {
    id: 'avance',
    title: 'Aller plus loin',
    sections: [parseSection('cycle-de-vie', c9s1), parseSection('defer-onpush', c9s2)],
  },
];

export interface SectionRef {
  section: Section;
  chapter: Chapter;
  chapterIndex: number;
  index: number;
  globalIndex: number;
}

export const SECTIONS: SectionRef[] = CHAPTERS.flatMap((chapter, chapterIndex) =>
  chapter.sections.map((section, index) => ({ section, chapter, chapterIndex, index, globalIndex: 0 })),
).map((ref, globalIndex) => ({ ...ref, globalIndex }));

export function findSection(id: string): SectionRef | undefined {
  return SECTIONS.find((s) => s.section.id === id);
}
