import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: 'help', title: 'faq.title', loadComponent: () => import('./pages/faq/faq').then((m) => m.Faq) },
  { path: '', title: 'start.title', loadComponent: () => import('./pages/start/start').then((m) => m.Start) },
  { path: 'requests', title: 'requests.title', loadComponent: () => import('./pages/requests/my-requests').then((m) => m.MyRequests) },
  { path: 'login', title: 'page.login', loadComponent: () => import('./pages/account/login').then((m) => m.Login) },
  { path: 'register', title: 'page.register', loadComponent: () => import('./pages/account/register').then((m) => m.Register) },
  { path: 'requests/new', title: 'start.request', loadComponent: () => import('./pages/requests/new-request').then((m) => m.NewRequest) },
  { path: 'requests/:id', title: 'page.requestDetail', loadComponent: () => import('./pages/requests/request-detail').then((m) => m.RequestDetail) }, // A5
  { path: 'helpers/:id', title: 'page.helperProfile', loadComponent: () => import('./pages/helpers/helper-profile').then((m) => m.HelperProfile) }, // A6
  { path: 'imprint', title: 'page.imprint', data: { page: 'imprint' }, loadComponent: () => import('./pages/legal/legal').then((m) => m.Legal) },
  { path: 'privacy', title: 'page.privacy', data: { page: 'privacy' }, loadComponent: () => import('./pages/legal/legal').then((m) => m.Legal) },
  { path: 'accessibility', title: 'page.accessibility', data: { page: 'accessibility' }, loadComponent: () => import('./pages/legal/legal').then((m) => m.Legal) },
  { path: 'contact', title: 'page.contact', loadComponent: () => import('./pages/contact/contact').then((m) => m.Contact) },
  { path: '**', title: 'page.notFound', loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound) },
];
