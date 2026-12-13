import type { Lang } from '../i18n';
import { parseSection, Section } from './parse';

import en0101 from '../../content/en/01-basics/01-first-component.md';
import en0102 from '../../content/en/01-basics/02-bindings.md';
import en0103 from '../../content/en/01-basics/03-control-flow.md';
import en0201 from '../../content/en/02-signals/01-signal-computed.md';
import en0202 from '../../content/en/02-signals/02-effect.md';
import en0203 from '../../content/en/02-signals/03-linked-signal.md';
import en0301 from '../../content/en/03-communication/01-input.md';
import en0302 from '../../content/en/03-communication/02-output.md';
import en0303 from '../../content/en/03-communication/03-model.md';
import en0304 from '../../content/en/03-communication/04-ng-content.md';
import en0401 from '../../content/en/04-services/01-services-inject.md';
import en0402 from '../../content/en/04-services/02-providers.md';
import en0501 from '../../content/en/05-directives-pipes/01-directives.md';
import en0502 from '../../content/en/05-directives-pipes/02-pipes.md';
import en0601 from '../../content/en/06-forms/01-reactive-forms.md';
import en0602 from '../../content/en/06-forms/02-custom-validators.md';
import en0701 from '../../content/en/07-rxjs-http/01-observables.md';
import en0702 from '../../content/en/07-rxjs-http/02-httpclient.md';
import en0703 from '../../content/en/07-rxjs-http/03-signals-rxjs.md';
import en0801 from '../../content/en/08-routing/01-routes.md';
import en0802 from '../../content/en/08-routing/02-guards-lazy.md';
import en0901 from '../../content/en/09-advanced/01-lifecycle.md';
import en0902 from '../../content/en/09-advanced/02-defer-onpush.md';

import fr0101 from '../../content/fr/01-basics/01-first-component.md';
import fr0102 from '../../content/fr/01-basics/02-bindings.md';
import fr0103 from '../../content/fr/01-basics/03-control-flow.md';
import fr0201 from '../../content/fr/02-signals/01-signal-computed.md';
import fr0202 from '../../content/fr/02-signals/02-effect.md';
import fr0203 from '../../content/fr/02-signals/03-linked-signal.md';
import fr0301 from '../../content/fr/03-communication/01-input.md';
import fr0302 from '../../content/fr/03-communication/02-output.md';
import fr0303 from '../../content/fr/03-communication/03-model.md';
import fr0304 from '../../content/fr/03-communication/04-ng-content.md';
import fr0401 from '../../content/fr/04-services/01-services-inject.md';
import fr0402 from '../../content/fr/04-services/02-providers.md';
import fr0501 from '../../content/fr/05-directives-pipes/01-directives.md';
import fr0502 from '../../content/fr/05-directives-pipes/02-pipes.md';
import fr0601 from '../../content/fr/06-forms/01-reactive-forms.md';
import fr0602 from '../../content/fr/06-forms/02-custom-validators.md';
import fr0701 from '../../content/fr/07-rxjs-http/01-observables.md';
import fr0702 from '../../content/fr/07-rxjs-http/02-httpclient.md';
import fr0703 from '../../content/fr/07-rxjs-http/03-signals-rxjs.md';
import fr0801 from '../../content/fr/08-routing/01-routes.md';
import fr0802 from '../../content/fr/08-routing/02-guards-lazy.md';
import fr0901 from '../../content/fr/09-advanced/01-lifecycle.md';
import fr0902 from '../../content/fr/09-advanced/02-defer-onpush.md';

export type { Section, QuizQuestion, Exercise } from './parse';

export interface Chapter {
  id: string;
  title: string;
  sections: Section[];
}

type Sources = Record<Lang, string>;

/**
 * Table of contents. To add a section: write src/content/en/… and src/content/fr/… (same file
 * name), import both above and list them here. The id is used in the URL.
 */
const MANIFEST: { id: string; title: Record<Lang, string>; sections: [string, Sources][] }[] = [
  {
    id: 'basics',
    title: { en: 'The basics', fr: 'Les bases' },
    sections: [
      ['first-component', { en: en0101, fr: fr0101 }],
      ['bindings', { en: en0102, fr: fr0102 }],
      ['control-flow', { en: en0103, fr: fr0103 }],
    ],
  },
  {
    id: 'signals',
    title: { en: 'Signals', fr: 'Signals' },
    sections: [
      ['signal-computed', { en: en0201, fr: fr0201 }],
      ['effect', { en: en0202, fr: fr0202 }],
      ['linked-signal', { en: en0203, fr: fr0203 }],
    ],
  },
  {
    id: 'communication',
    title: { en: 'Component communication', fr: 'Communication entre composants' },
    sections: [
      ['input', { en: en0301, fr: fr0301 }],
      ['output', { en: en0302, fr: fr0302 }],
      ['model', { en: en0303, fr: fr0303 }],
      ['ng-content', { en: en0304, fr: fr0304 }],
    ],
  },
  {
    id: 'services',
    title: { en: 'Services & injection', fr: 'Services & injection' },
    sections: [
      ['services-inject', { en: en0401, fr: fr0401 }],
      ['providers', { en: en0402, fr: fr0402 }],
    ],
  },
  {
    id: 'directives-pipes',
    title: { en: 'Directives & pipes', fr: 'Directives & pipes' },
    sections: [
      ['directives', { en: en0501, fr: fr0501 }],
      ['pipes', { en: en0502, fr: fr0502 }],
    ],
  },
  {
    id: 'forms',
    title: { en: 'Forms', fr: 'Formulaires' },
    sections: [
      ['reactive-forms', { en: en0601, fr: fr0601 }],
      ['custom-validators', { en: en0602, fr: fr0602 }],
    ],
  },
  {
    id: 'rxjs-http',
    title: { en: 'RxJS & HTTP', fr: 'RxJS & HTTP' },
    sections: [
      ['observables', { en: en0701, fr: fr0701 }],
      ['httpclient', { en: en0702, fr: fr0702 }],
      ['signals-rxjs', { en: en0703, fr: fr0703 }],
    ],
  },
  {
    id: 'routing',
    title: { en: 'Routing', fr: 'Routing' },
    sections: [
      ['routes', { en: en0801, fr: fr0801 }],
      ['guards-lazy', { en: en0802, fr: fr0802 }],
    ],
  },
  {
    id: 'advanced',
    title: { en: 'Going further', fr: 'Aller plus loin' },
    sections: [
      ['lifecycle', { en: en0901, fr: fr0901 }],
      ['defer-onpush', { en: en0902, fr: fr0902 }],
    ],
  },
];

export interface SectionRef {
  section: Section;
  chapter: Chapter;
  chapterIndex: number;
  index: number;
  globalIndex: number;
}

function build(lang: Lang) {
  const chapters: Chapter[] = MANIFEST.map((c) => ({
    id: c.id,
    title: c.title[lang],
    sections: c.sections.map(([id, src]) => parseSection(id, src[lang])),
  }));
  const sections: SectionRef[] = chapters
    .flatMap((chapter, chapterIndex) =>
      chapter.sections.map((section, index) => ({ section, chapter, chapterIndex, index, globalIndex: 0 })),
    )
    .map((ref, globalIndex) => ({ ...ref, globalIndex }));
  return { chapters, sections };
}

export const CONTENT: Record<Lang, { chapters: Chapter[]; sections: SectionRef[] }> = {
  en: build('en'),
  fr: build('fr'),
};

/** Section ids, identical in every language. */
export const SECTION_IDS: { id: string; hasExercise: boolean }[] = CONTENT.en.sections.map((s) => ({
  id: s.section.id,
  hasExercise: !!s.section.exercise,
}));

export function findSection(lang: Lang, id: string): SectionRef | undefined {
  return CONTENT[lang].sections.find((s) => s.section.id === id);
}
