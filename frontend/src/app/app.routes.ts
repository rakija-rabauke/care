import { Routes } from '@angular/router';

// `title` = translation key (see core/page-title.ts).
export const routes: Routes = [
  { path: '**', title: 'page.notFound', loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound) },
];
