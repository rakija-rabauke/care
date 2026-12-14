import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { TitleStrategy, provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';
import { PageTitleStrategy } from './core/page-title';
import { Auth } from './core/auth';
import { authInterceptor } from './core/auth-interceptor';
import { mockBackendInterceptor } from './core/mock-backend/mock-backend';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
    ),
    provideHttpClient(withInterceptors([authInterceptor, mockBackendInterceptor])),
    provideAppInitializer(() => inject(Auth).loadMe()),
    { provide: TitleStrategy, useClass: PageTitleStrategy },
  ],
};
