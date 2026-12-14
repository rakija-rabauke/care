import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from './auth';

const only = (allowed: (auth: Auth) => boolean): CanActivateFn => () => {
  const auth = inject(Auth);
  return auth.user() && allowed(auth) ? true : inject(Router).createUrlTree([auth.home()]);
};

export const authGuard = only(() => true);

/** Accounts, approvals, chat: only the C.A.R.E. team */
export const adminGuard = only((auth) => auth.isAdmin());

/** Activities, training, FAQs: approved organisations, and admins for moderation */
export const manageGuard = only((auth) => auth.isAdmin() || (auth.isOrganisation() && auth.approved()));

export const organisationGuard = only((auth) => auth.isOrganisation() && auth.approved());

export const pendingGuard = only((auth) => auth.isOrganisation() && !auth.approved());

/** Pages for families and volunteers */
export const userGuard = only((auth) => !auth.isAdmin() && !auth.isOrganisation());

/** Admins have their own messages page */
export const messagesGuard = only((auth) => !auth.isAdmin());

/** Volunteers see requests after their approval */
export const approvedGuard = only((auth) => auth.approved());
