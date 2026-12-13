import { Routes } from '@angular/router';
import { SECTION_IDS } from './content';
import { LessonPage } from './lesson/lesson-page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: `lesson/${SECTION_IDS[0].id}` },
  // section ids before the English translation
  { path: 'lesson/premier-composant', redirectTo: 'lesson/first-component' },
  { path: 'lesson/validateurs-formarray', redirectTo: 'lesson/custom-validators' },
  { path: 'lesson/cycle-de-vie', redirectTo: 'lesson/lifecycle' },
  { path: 'lesson/:id', component: LessonPage },
  { path: '**', redirectTo: '' },
];
