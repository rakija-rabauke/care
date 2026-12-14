import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Auth } from './auth';
import { authGuard } from './auth-guard';
import { authInterceptor } from './auth-interceptor';

@Component({ template: '' })
class Page {}

const USER = { id: 1, email: 'a@b.at', role: 'volunteer', fullName: 'Anna B.', approved: true };
const UNAUTHORIZED = { status: 401, statusText: 'Unauthorized' };

describe('Auth', () => {
  let auth: Auth;
  let http: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'login', component: Page },
          { path: '', canActivateChild: [authGuard], children: [{ path: 'profile', component: Page }] },
        ]),
      ],
    });
    auth = TestBed.inject(Auth);
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => http.verify());

  const restoreSession = async () => {
    const loaded = auth.loadMe();
    http.expectOne('/api/me').flush(USER);
    await loaded;
  };

  it('treats 401 at startup as logged out', async () => {
    const loaded = auth.loadMe();
    http.expectOne('/api/me').flush(null, UNAUTHORIZED);
    await loaded;
    expect(auth.user()).toBeNull();
  });

  it('sends the login as form data and loads the user', async () => {
    const done = auth.login('a+x@b.at', 'geheim&1');
    const req = http.expectOne('/api/login');
    expect(req.request.detectContentTypeHeader()).toContain('application/x-www-form-urlencoded');
    expect(new URLSearchParams(req.request.serializeBody() as string).get('email')).toBe('a+x@b.at');
    expect(new URLSearchParams(req.request.serializeBody() as string).get('password')).toBe('geheim&1');
    req.flush(null, { status: 204, statusText: 'No Content' });
    await Promise.resolve();
    http.expectOne('/api/me').flush(USER);
    await done;
    expect(auth.user()?.fullName).toBe('Anna B.');
  });

  it('passes on a wrong password', async () => {
    const done = auth.login('a@b.at', 'falsch');
    http.expectOne('/api/login').flush(null, UNAUTHORIZED);
    await expect(done).rejects.toMatchObject({ status: 401 });
    expect(auth.user()).toBeNull();
  });

  it('only lets logged-in users open protected pages', async () => {
    await router.navigate(['/profile']);
    expect(router.url).toBe('/login');
    await restoreSession();
    await router.navigate(['/profile']);
    expect(router.url).toBe('/profile');
  });

  it('goes to the login page when the session has expired', async () => {
    await restoreSession();
    await router.navigate(['/profile']);
    TestBed.inject(HttpClient).get('/api/requests').subscribe({ error: () => undefined });
    http.expectOne('/api/requests').flush(null, UNAUTHORIZED);
    expect(auth.user()).toBeNull();
    await vi.waitFor(() => expect(router.url).toBe('/login'));
  });
});
