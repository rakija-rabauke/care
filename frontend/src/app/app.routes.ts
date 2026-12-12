import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: 'help', title: 'faq.title', loadComponent: () => import('./pages/faq/faq').then((m) => m.Faq) },
  { path: '', title: 'start.title', loadComponent: () => import('./pages/start/start').then((m) => m.Start) },
  { path: '**', title: 'page.notFound', loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound) },
];
