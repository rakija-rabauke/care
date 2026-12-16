import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { routes } from '../../app.routes';
import { Auth, UserRole } from '../../core/auth';
import { Data } from '../../core/data';
import { Login } from '../account/login';
import { ContentEditor } from '../manage/content-editor';
import { ManageActivities } from '../manage/manage-activities';
import { AdminMessages } from './admin-messages';
import { AdminUsers } from './admin-users';

const NO_CONTENT = { status: 204, statusText: 'No Content' };
const ANNA = { id: 2, email: 'anna@b.at', role: 'relative', fullName: 'Anna Berger', createdAt: '2026-12-01T10:00:00Z', blocked: false, approved: true, certificates: [] };
const TEAM = { id: 1, email: 'team@b.at', role: 'admin', fullName: 'Team', createdAt: '2026-12-01T10:00:00Z', blocked: false, approved: true, certificates: [] };
const VERA = {
  ...ANNA, id: 3, email: 'vera@b.at', role: 'volunteer', fullName: 'Vera Vogel', approved: false, district: 'Linz', about: 'Hallo',
  certificates: [{ id: 1, volunteer: 'Vera Vogel', email: 'vera@b.at', organisation: 'Pflege Linz', title: 'Demenz verstehen', completedOn: '2026-01-10' }],
};
const FAQ = { id: 5, topic: 'safety', questionDe: 'Frage?', answerDe: 'Antwort', questionEn: 'Question?', answerEn: 'Answer', updatedBy: null, updatedAt: null };

describe('Admin area', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  const loginAs = async (role: UserRole, approved = true) => {
    const loaded = TestBed.inject(Auth).loadMe();
    http.expectOne('/api/me').flush({ id: 1, email: 'x@b.at', role, fullName: 'Max Muster', approved });
    await loaded;
  };
  const el = (f: ComponentFixture<unknown>) => f.nativeElement as HTMLElement;
  const settle = async (f: ComponentFixture<unknown>) => {
    await new Promise((r) => setTimeout(r));
    await f.whenStable();
  };
  const button = (f: ComponentFixture<unknown>, text: string) =>
    [...el(f).querySelectorAll('button')].find((b) => b.textContent?.trim().startsWith(text))!;

  it('gives every role its own area', async () => {
    const router = TestBed.inject(Router);
    const open = async (url: string) => {
      await router.navigateByUrl(url);
      return router.url;
    };
    expect(await open('/admin/users')).toBe('/login');
    await loginAs('relative');
    expect(await open('/manage/faqs')).toBe('/');
    await loginAs('volunteer', false);
    expect(await open('/training')).toBe('/training');
    expect(await open('/nearby')).toBe('/');
    await loginAs('organisation', false);
    expect(await open('/manage/activities')).toBe('/pending');
    await loginAs('organisation');
    expect(await open('/manage/certificates')).toBe('/manage/certificates');
    expect(await open('/pending')).toBe('/manage/activities');
    await open('/profile');
    expect(await open('/admin/users')).toBe('/manage/activities');
    await loginAs('admin');
    expect(await open('/calendar')).toBe('/admin/users');
    expect(await open('/manage/faqs')).toBe('/manage/faqs');
    expect(await open('/manage/certificates')).toBe('/admin/users');
    expect(await open('/profile')).toBe('/profile');
  });

  it('shows the start page under the empty address', async () => {
    await loginAs('relative');
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/');
    let route = router.routerState.snapshot.root;
    while (route.firstChild) route = route.firstChild;
    expect(route.title).toBe('start.title');
  });

  it('tells blocked users at the login why they cannot log in', async () => {
    const f = TestBed.createComponent(Login);
    await f.whenStable();
    const fill = (id: string, value: string) => {
      const input = el(f).querySelector<HTMLInputElement>(id)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    fill('#login-email', 'a@b.at');
    fill('#login-password', 'test1234');
    button(f, 'Anmelden').click();
    http.expectOne('/api/login').flush(null, { status: 423, statusText: 'Locked' });
    await settle(f);
    expect(el(f).querySelector('[role=alert]')?.textContent).toContain('gesperrt');
  });

  it('blocks a user only after confirmation, but not the own account', async () => {
    await loginAs('admin');
    const f = TestBed.createComponent(AdminUsers);
    http.expectOne('/api/admin/users').flush([ANNA, TEAM]);
    await settle(f);
    expect([...el(f).querySelectorAll('button')].filter((b) => b.textContent?.trim().startsWith('Sperren')).length).toBe(1);

    button(f, 'Sperren').click();
    await settle(f);
    http.expectNone('/api/admin/users/2/block');
    button(f, 'Ja, sperren').click();
    const req = http.expectOne('/api/admin/users/2/block');
    expect(req.request.method).toBe('PUT');
    req.flush(null, NO_CONTENT);
    await settle(f);
    expect(el(f).querySelector('[role=status]')?.textContent).toContain('Anna Berger ist jetzt gesperrt');
    expect(button(f, 'Entsperren')).toBeTruthy();
  });

  it('deletes an account only after blocking and confirmation', async () => {
    await loginAs('admin');
    const f = TestBed.createComponent(AdminUsers);
    http.expectOne('/api/admin/users').flush([ANNA, { ...VERA, blocked: true }]);
    await settle(f);
    expect([...el(f).querySelectorAll('button')].filter((b) => b.textContent?.trim().startsWith('Löschen')).length).toBe(1);

    button(f, 'Löschen').click();
    await settle(f);
    expect(el(f).textContent).toContain('Vera Vogel endgültig löschen?');
    http.expectNone('/api/admin/users/3');
    button(f, 'Ja, löschen').click();
    http.expectOne({ method: 'DELETE', url: '/api/admin/users/3' }).flush(null, NO_CONTENT);
    await settle(f);
    expect(el(f).querySelector('[role=status]')?.textContent).toContain('Vera Vogel wurde gelöscht');
    expect(el(f).querySelectorAll('.admin-row').length).toBe(1);
  });

  it('approves a volunteer and shows the confirmed training', async () => {
    await loginAs('admin');
    const f = TestBed.createComponent(AdminUsers);
    http.expectOne('/api/admin/users').flush([ANNA, VERA]);
    await settle(f);
    expect(el(f).textContent).toContain('bestätigt von Pflege Linz');
    button(f, 'Wartet auf Freigabe').click();
    await settle(f);
    expect(el(f).querySelectorAll('.admin-row').length).toBe(1);
    button(f, 'Freigeben').click();
    http.expectOne({ method: 'PUT', url: '/api/admin/users/3/approval' }).flush(null, NO_CONTENT);
    await settle(f);
    expect(el(f).querySelector('[role=status]')?.textContent).toContain('Vera Vogel ist jetzt freigegeben');
    expect(el(f).querySelectorAll('.admin-row').length).toBe(0);
  });

  it('does not approve a volunteer without a profile', async () => {
    await loginAs('admin');
    const f = TestBed.createComponent(AdminUsers);
    http.expectOne('/api/admin/users').flush([{ ...VERA, district: null, about: null }]);
    await settle(f);
    expect(el(f).textContent).toContain('Profil noch nicht ausgefüllt');
    expect(button(f, 'Freigeben')).toBeUndefined();
  });

  it('shows one account as a profile', async () => {
    await loginAs('admin');
    const f = TestBed.createComponent(AdminUsers);
    f.componentRef.setInput('id', '3');
    http.expectOne('/api/admin/users').flush([ANNA, VERA]);
    await settle(f);
    expect(el(f).querySelector('h1')?.textContent).toBe('Vera Vogel');
    expect(el(f).querySelectorAll('.admin-row').length).toBe(1);
    expect(el(f).querySelector('[role=search]')).toBeNull();
  });

  it('lets organisations write only with the team, also before the approval', async () => {
    const data = TestBed.inject(Data);
    await loginAs('organisation', false);
    TestBed.tick();
    http.expectOne('/api/support').flush([]);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/messages/team');
    expect(router.url).toBe('/messages/team');
    expect(data.conversations().map((c) => c.id)).toEqual(['team']);
    await loginAs('admin');
    await router.navigateByUrl('/messages');
    expect(router.url).toBe('/admin/users');
  });

  it('lets admins only remove activities', async () => {
    await loginAs('admin');
    const f = TestBed.createComponent(ManageActivities);
    http.expectOne('/api/activities').flush([
      { id: 4, organisation: 'Pflege Linz', title: 'Singkreis', description: 'x', location: 'Linz', contact: '1', date: '2026-12-20', start: '14:00', end: '15:00' },
    ]);
    await settle(f);
    expect(button(f, 'Bearbeiten')).toBeUndefined();
    button(f, 'Löschen').click();
    await settle(f);
    button(f, 'Ja, löschen').click();
    http.expectOne({ method: 'DELETE', url: '/api/admin/activities/4' }).flush(null, NO_CONTENT);
    await settle(f);
    expect(el(f).textContent).not.toContain('Singkreis');
  });

  it('answers a user as the team', async () => {
    const f = TestBed.createComponent(AdminMessages);
    http.expectOne('/api/admin/users').flush([ANNA]);
    f.componentRef.setInput('userId', '2');
    await settle(f);
    http.expectOne('/api/admin/support/2').flush([{ id: 1, fromTeam: false, text: 'Hallo', sentAt: '2026-12-01T10:00:00Z', read: false }]);
    await settle(f);
    http.expectOne('/api/admin/support/2/read').flush(null, NO_CONTENT);
    expect(el(f).querySelector('h1')?.textContent?.trim()).toBe('Anna Berger');
    expect(el(f).querySelector('h1 a')?.getAttribute('href')).toBe('/admin/users/2');

    const field = el(f).querySelector('textarea')!;
    field.value = 'Guten Tag';
    field.dispatchEvent(new Event('input'));
    await settle(f);
    button(f, 'Senden').click();
    const req = http.expectOne({ method: 'POST', url: '/api/admin/support/2' });
    expect(req.request.body).toEqual({ text: 'Guten Tag' });
    req.flush({ id: 2, fromTeam: true, text: 'Guten Tag', sentAt: '2026-12-01T10:01:00Z', read: false });
    await settle(f);
    expect(el(f).querySelector('.bubble--me')?.textContent).toContain('Guten Tag');
    expect(el(f).querySelector('textarea')!.value).toBe('');
  });

  it('shows team messages to the user as a conversation', async () => {
    const data = TestBed.inject(Data);
    await loginAs('relative');
    TestBed.tick();
    http.expectOne('/api/support').flush([{ id: 1, fromTeam: true, text: 'Willkommen', sentAt: '2026-12-01T10:00:00Z', read: false }]);
    await Promise.resolve();
    expect(data.conversation('team')).toMatchObject({ unread: 1, messages: [{ fromMe: false, text: 'Willkommen' }] });
    data.markRead('team');
    http.expectOne('/api/support/read').flush(null, NO_CONTENT);
    expect(data.conversation('team')?.unread).toBe(0);
  });

  it('edits FAQs, but only with complete texts', async () => {
    const f = TestBed.createComponent(ContentEditor);
    f.componentRef.setInput('kind', 'faq');
    await f.whenStable();
    http.expectOne('/api/faqs').flush([FAQ]);
    await settle(f);
    button(f, 'Bearbeiten').click();
    await settle(f);
    const answer = el(f).querySelector<HTMLTextAreaElement>('#content-answerDe')!;
    const type = (value: string) => {
      answer.value = value;
      answer.dispatchEvent(new Event('input'));
    };
    type(' ');
    button(f, 'Speichern').click();
    await settle(f);
    expect(el(f).querySelector('#content-answerDe-error')).toBeTruthy();

    type('Neu');
    button(f, 'Speichern').click();
    const req = http.expectOne('/api/faqs/5');
    expect(req.request.method).toBe('PUT');
    req.flush({ ...FAQ, answerDe: 'Neu' });
    await settle(f);
    expect(el(f).querySelector('.admin-row__text')?.textContent).toBe('Neu');
  });
});
