import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { Auth } from './auth';

const EXPECTED_401 = ['/api/login', '/api/me'];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (EXPECTED_401.includes(req.url)) return next(req);
  const auth = inject(Auth);
  const router = inject(Router);
  return next(req).pipe(
    tap({
      error: (e: unknown) => {
        if (!(e instanceof HttpErrorResponse) || e.status !== 401) return;
        auth.clear();
        router.navigate(['/login']);
      },
    }),
  );
};
