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

  it('logs in example accounts without the real backend', async () => {
    await auth.login('admin@beispiel.at', 'egal');
    expect(auth.isAdmin()).toBe(true);
    expect((await get<unknown[]>('/api/admin/users')).length).toBe(5);
  });

  it('uses the real backend for real accounts and counts them as approved', async () => {
    const done = auth.login('vera@b.at', 'geheim123');
    real.expectOne('/api/login').flush(null, { status: 204, statusText: 'No Content' });
    await Promise.resolve();
    real.expectOne('/api/me').flush({ id: 3, email: 'vera@b.at', role: 'volunteer', fullName: 'Vera V.' });
    await done;
    expect(auth.user()).toMatchObject({ id: 3, approved: true });
  });

  it('registers an organisation that works after the approval', async () => {
    await auth.register({ email: 'org@b.at', password: 'geheim123', role: 'organisation', fullName: 'Org' });
    expect(localStorage.getItem('care-mock-backend')).not.toContain('geheim123');
    await auth.login('org@b.at', 'geheim123');
    expect(auth.home()).toBe('/pending');
    const id = auth.user()!.id;
    await auth.login('admin@beispiel.at', 'x');
    await put(`/api/admin/users/${id}/approval`);
    await auth.login('org@b.at', 'geheim123');
    expect(auth.home()).toBe('/manage/activities');
  });

  it('logs out blocked users and does not let them in again', async () => {
    await auth.login('angehoerige@beispiel.at', 'x');
    const id = auth.user()!.id;
    await auth.login('admin@beispiel.at', 'x');
    await expect(put(`/api/admin/users/${auth.user()!.id}/block`)).rejects.toMatchObject({ status: 400 });
    await put(`/api/admin/users/${id}/block`);
    await expect(auth.login('angehoerige@beispiel.at', 'x')).rejects.toMatchObject({ status: 423 });
  });

  it('connects the chat of a user with the team', async () => {
    await auth.login('angehoerige@beispiel.at', 'x');
    const id = auth.user()!.id;
    await post('/api/support', { text: 'Hallo' });
    await auth.login('admin@beispiel.at', 'x');
    expect(await get('/api/admin/support')).toMatchObject([{ userId: id, lastText: 'Hallo', unread: 2 }]);
    await post(`/api/admin/support/${id}/read`);
    expect(await get('/api/admin/support')).toMatchObject([{ unread: 0 }]);
  });

  it('lets organisations only change their own activities', async () => {
    await auth.register({ email: 'org@b.at', password: 'geheim123', role: 'organisation', fullName: 'Org' });
    await auth.login('org@b.at', 'geheim123');
    expect(await get('/api/organisation/activities')).toEqual([]);
    await expect(firstValueFrom(http.delete('/api/organisation/activities/1'))).rejects.toMatchObject({ status: 404 });
  });
});
