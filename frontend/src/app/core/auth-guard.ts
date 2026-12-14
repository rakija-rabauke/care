import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { Auth } from './auth';

export const authGuard: CanActivateChildFn = () =>
  inject(Auth).user() ? true : inject(Router).createUrlTree(['/login']);
