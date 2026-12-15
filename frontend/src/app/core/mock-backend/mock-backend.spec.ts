import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Auth } from '../auth';
import { authInterceptor } from '../auth-interceptor';
import { mockBackendInterceptor } from './mock-backend';

describe('MockBackend', () => {
  let auth: Auth;
  let http: HttpClient;
  let real: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor, mockBackendInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    auth = TestBed.inject(Auth);
    http = TestBed.inject(HttpClient);
    real = TestBed.inject(HttpTestingController);
  });

  afterEach(() => real.verify());

  const get = <T>(url: string) => firstValueFrom(http.get<T>(url));
  const post = <T>(url: string, body: unknown = null) => firstValueFrom(http.post<T>(url, body));
  const put = (url: string) => firstValueFrom(http.put(url, null));
  const ADMIN = { id: 4, email: 'admin@b.at', role: 'admin', fullName: 'Team', approved: true };
  const loginReal = async (user: { email: string }) => {
    const done = auth.login(user.email, 'geheim123');
    real.expectOne('/api/login').flush(null, { status: 204, statusText: 'No Content' });
    await Promise.resolve();
    real.expectOne('/api/me').flush(user);
    await done;
  };

  it('logs in example organisations without the real backend', async () => {
    await auth.login('organisation@beispiel.at', 'egal');
    expect(auth.home()).toBe('/manage/activities');
  });

  it('has no example admin, admins are real accounts', async () => {
    const done = auth.login('admin@beispiel.at', 'demo1234');
    real.expectOne('/api/login').flush(null, { status: 401, statusText: 'Unauthorized' });
    await expect(done).rejects.toMatchObject({ status: 401 });
  });

  it('adds the example organisations to the real users', async () => {
    await loginReal(ADMIN);
    const users = get<{ email: string }[]>('/api/admin/users');
    real.expectOne('/api/admin/users').flush([ADMIN]);
    const emails = (await users).map((u) => u.email);
    expect(emails).toContain('admin@b.at');
    expect(emails).toContain('organisation@beispiel.at');
    const approval = put('/api/admin/users/3/approval');
    real.expectOne('/api/admin/users/3/approval').flush(null);
    await approval;
  });

  it('uses the real backend for real accounts', async () => {
    await loginReal({ id: 3, email: 'vera@b.at', role: 'volunteer', fullName: 'Vera V.', approved: true, hasProfile: true } as { email: string });
    expect(auth.user()).toMatchObject({ id: 3, approved: true, hasProfile: true });
  });

  it('sends registrations of organisations to the backend', async () => {
    const done = auth.register({ email: 'org@b.at', password: 'geheim123', role: 'organisation', fullName: 'Org' });
    real.expectOne('/api/register').flush({ id: 7, email: 'org@b.at', role: 'organisation', fullName: 'Org', approved: false });
    await done;
    expect(localStorage.getItem('care-mock-backend') ?? '').not.toContain('org@b.at');
  });

  it('sends blocking of real users to the backend and keeps the rest of the admin area here', async () => {
    await loginReal(ADMIN);

    const block = put('/api/admin/users/5/block');
    real.expectOne('/api/admin/users/5/block').flush(null);
    await block;

    // still answered here: afterEach checks that nothing else went to the real backend
    expect(await get<unknown[]>('/api/admin/support')).not.toHaveLength(0);
    await firstValueFrom(http.delete('/api/admin/activities/1'));
  });

  it('logs out blocked example organisations and does not let them in again', async () => {
    await auth.login('organisation@beispiel.at', 'x');
    const id = auth.user()!.id;
    await loginReal(ADMIN);
    await put(`/api/admin/users/${id}/block`);
    await expect(auth.login('organisation@beispiel.at', 'x')).rejects.toMatchObject({ status: 423 });
  });

  it('connects the chat of a user with the team', async () => {
    await auth.login('organisation@beispiel.at', 'x');
    const id = auth.user()!.id;
    await post('/api/support', { text: 'Hallo' });
    await loginReal(ADMIN);
    expect(await get('/api/admin/support')).toMatchObject([{ userId: id, lastText: 'Hallo', unread: 1 }, {}]);
    await post(`/api/admin/support/${id}/read`);
    expect(await get('/api/admin/support')).toMatchObject([{ unread: 0 }, {}]);
  });

  it('lets organisations only change their own activities', async () => {
    await loginReal({ id: 2, email: 'org@b.at', role: 'organisation', fullName: 'Org', approved: true } as { email: string });
    expect(await get('/api/organisation/activities')).toEqual([]);
    await expect(firstValueFrom(http.delete('/api/organisation/activities/1'))).rejects.toMatchObject({ status: 404 });
  });
});
