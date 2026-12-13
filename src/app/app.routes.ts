import { Routes } from '@angular/router';
import { SECTIONS } from './content';
import { LessonPage } from './lesson/lesson-page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: `lesson/${SECTIONS[0].section.id}` },
  { path: 'lesson/:id', component: LessonPage },
  { path: '**', redirectTo: '' },
];
