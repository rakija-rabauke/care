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
  const ADMIN = { id: 4, email: 'admin@b.at', role: 'admin', fullName: 'Team', approved: true };
  const ORG = { id: 11, email: 'organisation@beispiel.at', role: 'organisation', fullName: 'Pflegedienst Beispiel', approved: true };
  const login = async (user: typeof ADMIN) => {
    const done = auth.login(user.email, 'geheim123');
    real.expectOne('/api/login').flush(null, { status: 204, statusText: 'No Content' });
    await Promise.resolve();
    real.expectOne('/api/me').flush(user);
    await done;
  };

  it('gives the example organisation its activities and certificates', async () => {
    await login(ORG);
    expect(auth.home()).toBe('/manage/activities');
    expect(await get('/api/organisation/activities')).toMatchObject([{ title: 'Gemeinsam singen', organisationId: 11 }]);
    expect(await get('/api/organisation/certificates')).toMatchObject([{ title: 'Demenz verstehen' }]);
  });

  it('keeps them if the database was created again with other ids', async () => {
    await login(ORG);
    await login({ ...ORG, id: 12 });
    expect(await get('/api/organisation/activities')).toHaveLength(1);
    await login({ ...ADMIN, id: 11 });
    expect(await get('/api/activities')).toHaveLength(1);
  });

  it('only adds the certificates to the users of the backend', async () => {
    await login(ADMIN);
    const isabella = { ...ADMIN, id: 8, email: 'isabella.m@beispiel.at', role: 'volunteer', fullName: 'Isabella M.', blocked: false, certificates: [] };
    const users = get('/api/admin/users');
    real.expectOne('/api/admin/users').flush([{ ...ADMIN, blocked: false, certificates: [] }, isabella]);
    expect(await users).toMatchObject([{ id: 4, certificates: [] }, { id: 8, certificates: [{ title: 'Demenz verstehen' }] }]);
  });

  it('confirms trainings of volunteers that were never seen in this browser', async () => {
    const confirm = (email: string) => post('/api/organisation/certificates', { email, title: 'Erste Hilfe', completedOn: '2026-12-01' });
    await login(ADMIN);
    await login(ORG);
    await confirm('Neu@b.at');
    await expect(confirm(ADMIN.email)).rejects.toMatchObject({ status: 404 });

    await login(ADMIN);
    const users = get('/api/admin/users');
    real.expectOne('/api/admin/users').flush([{ ...ADMIN, id: 20, email: 'neu@b.at', role: 'volunteer', blocked: false, certificates: [] }]);
    expect(await users).toMatchObject([{ certificates: [{ title: 'Erste Hilfe' }] }]);
  });

  it('hides the activities of blocked organisations', async () => {
    await login(ORG);
    await login(ADMIN);
    expect(await get('/api/activities')).toHaveLength(1);
    const block = firstValueFrom(http.put('/api/admin/users/11/block', null));
    real.expectOne('/api/admin/users/11/block').flush(null);
    await block;
    expect(await get('/api/activities')).toHaveLength(0);
  });

  it('sends all chats to the backend', async () => {
    await login(ORG);
    const asked = post('/api/support', { text: 'Frage' });
    real.expectOne({ method: 'POST', url: '/api/support' }).flush({ id: 1 });
    await asked;
    await login(ADMIN);
    const list = get('/api/admin/support');
    real.expectOne('/api/admin/support').flush([]);
    expect(await list).toEqual([]);
  });

  it('lets organisations only change their own activities', async () => {
    await login({ id: 2, email: 'org@b.at', role: 'organisation', fullName: 'Org', approved: true });
    expect(await get('/api/organisation/activities')).toEqual([]);
    await expect(firstValueFrom(http.delete('/api/organisation/activities/1'))).rejects.toMatchObject({ status: 404 });
  });
});
