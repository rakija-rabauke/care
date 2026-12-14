import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { authGuard } from './core/auth-guard';
import { Data } from './core/data';

/** Volunteers find their requests under /nearby, so /requests sends them there. */
const volunteersToNearby = () =>
  inject(Data).role() === 'volunteer' ? inject(Router).createUrlTree(['/nearby']) : true;

export const routes: Routes = [
  { path: 'help', title: 'faq.title', loadComponent: () => import('./pages/faq/faq').then((m) => m.Faq) },
  { path: 'login', title: 'page.login', loadComponent: () => import('./pages/account/login').then((m) => m.Login) },
  { path: 'register', title: 'page.register', data: { formExit: '/login' }, loadComponent: () => import('./pages/account/register').then((m) => m.Register) },
  { path: 'imprint', title: 'page.imprint', data: { page: 'imprint' }, loadComponent: () => import('./pages/legal/legal').then((m) => m.Legal) },
  { path: 'privacy', title: 'page.privacy', data: { page: 'privacy' }, loadComponent: () => import('./pages/legal/legal').then((m) => m.Legal) },
  { path: 'accessibility', title: 'page.accessibility', data: { page: 'accessibility' }, loadComponent: () => import('./pages/legal/legal').then((m) => m.Legal) },
  { path: 'contact', title: 'page.contact', loadComponent: () => import('./pages/contact/contact').then((m) => m.Contact) },
  // logged in only
  {
    path: '',
    canActivateChild: [authGuard],
    children: [
      { path: '', title: 'start.title', loadComponent: () => import('./pages/start/start').then((m) => m.Start) },
      { path: 'requests', canActivate: [volunteersToNearby], title: 'requests.title', loadComponent: () => import('./pages/requests/my-requests').then((m) => m.MyRequests) },
      { path: 'requests/new', title: 'start.request', data: { formExit: '/' }, loadComponent: () => import('./pages/requests/new-request').then((m) => m.NewRequest) },
      { path: 'requests/:id', title: 'page.requestDetail', loadComponent: () => import('./pages/requests/request-detail').then((m) => m.RequestDetail) },
      { path: 'helpers/:id', title: 'page.helperProfile', loadComponent: () => import('./pages/helpers/helper-profile').then((m) => m.HelperProfile) },
      { path: 'profile', title: 'page.profile', loadComponent: () => import('./pages/profile/profile').then((m) => m.Profile) },
      { path: 'profile/badges', title: 'badges.title', loadComponent: () => import('./pages/profile/badges/badges').then((m) => m.Badges) },
      { path: 'nearby', title: 'nearby.title', loadComponent: () => import('./pages/volunteer/nearby').then((m) => m.Nearby) },
      { path: 'nearby/:id', title: 'page.offer', loadComponent: () => import('./pages/volunteer/offer-detail').then((m) => m.OfferDetail) },
      { path: 'nearby/:id/accepted', title: 'offer.thanks', data: { accepted: true }, loadComponent: () => import('./pages/volunteer/offer-detail').then((m) => m.OfferDetail) },
      { path: 'calendar', title: 'page.calendar', loadComponent: () => import('./pages/calendar/calendar').then((m) => m.Calendar) },
      { path: 'rate/:id', title: 'page.rate', data: { formExit: '/calendar' }, loadComponent: () => import('./pages/rating/rate-visit').then((m) => m.RateVisit) },
      { path: 'messages', title: 'page.messages', loadComponent: () => import('./pages/messages/messages').then((m) => m.Messages) },
      { path: 'messages/:id', title: 'page.messages', loadComponent: () => import('./pages/messages/messages').then((m) => m.Messages) },
    ],
  },
  { path: '**', title: 'page.notFound', loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound) },
];
