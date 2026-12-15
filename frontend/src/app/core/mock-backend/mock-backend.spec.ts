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

  /** Login of an account that the real backend knows */
  const loginReal = async (user: { id: number; role: string }) => {
    const done = auth.login(`${user.role}@b.at`, 'geheim123');
    real.expectOne('/api/login').flush(null, { status: 204, statusText: 'No Content' });
    await Promise.resolve();
    real.expectOne('/api/me').flush({ ...user, email: `${user.role}@b.at`, fullName: 'Test', approved: true });
    await done;
  };

  it('logs in example accounts without the real backend', async () => {
    await auth.login('organisation@beispiel.at', 'egal');
    expect(auth.user()?.role).toBe('organisation');
  });

  it('has no example admin, admins are real accounts', async () => {
    const done = auth.login('admin@beispiel.at', 'demo1234');
    real.expectOne('/api/login').flush(null, { status: 401, statusText: 'Unauthorized' });
    await expect(done).rejects.toMatchObject({ status: 401 });
  });

  it('uses the real backend for real accounts', async () => {
    const done = auth.login('vera@b.at', 'geheim123');
    real.expectOne('/api/login').flush(null, { status: 204, statusText: 'No Content' });
    await Promise.resolve();
    real.expectOne('/api/me').flush({ id: 3, email: 'vera@b.at', role: 'volunteer', fullName: 'Vera V.', approved: true });
    await done;
    expect(auth.user()).toMatchObject({ id: 3, approved: true });
  });

  it('sends registrations of organisations to the backend', async () => {
    const done = auth.register({ email: 'org@b.at', password: 'geheim123', role: 'organisation', fullName: 'Org' });
    real.expectOne('/api/register').flush({ id: 7, email: 'org@b.at', role: 'organisation', fullName: 'Org', approved: false });
    await done;
    expect(localStorage.getItem('care-mock-backend') ?? '').not.toContain('org@b.at');
  });

  it('sends user management to the backend and keeps the rest of the admin area here', async () => {
    await loginReal({ id: 1, role: 'admin' });

    const users = get('/api/admin/users');
    real.expectOne('/api/admin/users').flush([]);
    expect(await users).toEqual([]);

    const approval = put('/api/admin/users/5/approval');
    real.expectOne('/api/admin/users/5/approval').flush(null);
    await approval;

    const block = put('/api/admin/users/5/block');
    real.expectOne('/api/admin/users/5/block').flush(null);
    await block;

    // still answered here: afterEach checks that nothing else went to the real backend
    expect(await get<unknown[]>('/api/admin/support')).not.toHaveLength(0);
    await firstValueFrom(http.delete('/api/admin/activities/1'));
  });

  it('connects the chat of a user with the team', async () => {
    await auth.login('organisation@beispiel.at', 'x');
    const id = auth.user()!.id;
    await post('/api/support', { text: 'Hallo' });
    await loginReal({ id: 1, role: 'admin' });
    expect(await get('/api/admin/support')).toMatchObject([{ userId: id, lastText: 'Hallo', unread: 1 }, {}]);
    await post(`/api/admin/support/${id}/read`);
    expect(await get('/api/admin/support')).toMatchObject([{ unread: 0 }, {}]);
  });

  it('lets organisations only change their own activities', async () => {
    await loginReal({ id: 2, role: 'organisation' });
    expect(await get('/api/organisation/activities')).toEqual([]);
    await expect(firstValueFrom(http.delete('/api/organisation/activities/1'))).rejects.toMatchObject({ status: 404 });
  });

});
