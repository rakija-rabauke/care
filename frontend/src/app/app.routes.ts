import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', title: 'start.title', loadComponent: () => import('./pages/start/start').then((m) => m.Start) },
  { path: '**', title: 'page.notFound', loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound) },
];
