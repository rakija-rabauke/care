import { HttpTestingController } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Auth, AuthUser } from '../core/auth';
import { EVA, JOSEF, NO_CONTENT, answerLoad, inDays, loginAs, request, settle } from '../core/data.testing';
import { HelpRequest } from '../core/mock-data';
import { Settings } from '../core/settings';
import { Header } from '../layout/header/header';
import { Calendar } from './calendar/calendar';
import { CaredPersons } from './profile/cared-persons';
import { Profile } from './profile/profile';
import { Start } from './start/start';

const helper = { id: 4, name: 'Isabella M.' };

describe('Person with dementia', () => {
  const visits = [
    request({ id: 1, title: 'Vergangen', date: inDays(-3), status: 'done', helper }),
    request({ id: 2, title: 'Offen heute', date: inDays(0), status: 'urgent' }),
    request({ id: 3, title: 'Offen morgen', date: inDays(1) }),
    request({ id: 4, title: 'Kartenspielen', date: inDays(2), status: 'confirmed', helper }),
    request({ id: 5, title: 'Spaziergang', date: inDays(40), status: 'confirmed', helper }),
  ];

  async function show(page: Type<unknown>, familyContact: AuthUser['familyContact'], requests: HelpRequest[] = visits): Promise<HTMLElement> {
    const http = loginAs('self');
    const user = TestBed.inject(Auth).user as unknown as { update: (change: (u: AuthUser) => AuthUser) => void };
    user.update((u) => ({ ...u, familyContact }));
    const f = TestBed.createComponent(page);
    await answerLoad(http, requests);
    await f.whenStable();
    return f.nativeElement as HTMLElement;
  }

  it('shows only accepted visits and the family on the start page', async () => {
    const el = await show(Start, { name: 'James S.', phone: '+43 732 000000' });
    expect(el.textContent).toContain('Heute kommt niemand zu Besuch');
    expect(el.textContent).toContain('Kartenspielen');
    expect(el.textContent).not.toContain('Offen');
    expect(el.querySelector('a[href="tel:+43 732 000000"]')).toBeTruthy();
    expect(el.textContent).toContain('James S.: +43 732 000000');
    expect(el.querySelector('a[href="/profile"]')).toBeTruthy();
    expect(el.querySelector('#not-connected')).toBeNull();
  });

  it('explains what to do while the account is not connected', async () => {
    const el = await show(Start, null, []);
    expect(el.querySelector('#not-connected')).toBeTruthy();
    expect(el.querySelector('a[href^="tel:"]')).toBeNull();
  });

  it('lists all next visits in the calendar, also those of later months', async () => {
    const el = await show(Calendar, null);
    const titles = [...el.querySelectorAll('.visit__title')].map((t) => t.textContent?.trim());
    expect(titles).toEqual(['Kartenspielen', 'Spaziergang']);
    expect(el.querySelector('.cal-nav')).toBeNull();
  });

  it('reaches the display settings from the menu', async () => {
    const header = await show(Header, null);
    expect(header.querySelector('#main-nav a[href="/profile"]')).toBeTruthy();
    const f = TestBed.createComponent(Profile);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    el.querySelectorAll<HTMLInputElement>('input[name=font-size]')[2].click();
    expect(TestBed.inject(Settings).fontSize()).toBe('xlarge');
  });
});

describe('Account for a cared person', () => {
  let http: HttpTestingController;
  let el: HTMLElement;
  const url = `/api/cared-persons/${EVA.id}/account`;

  const click = async (selector: string) => {
    el.querySelector<HTMLElement>(selector)!.click();
    await settle();
  };
  const fill = (id: string, value: string) => {
    const field = el.querySelector<HTMLInputElement>(id)!;
    field.value = value;
    field.dispatchEvent(new Event('input'));
  };

  beforeEach(async () => {
    http = loginAs('relative');
    el = TestBed.createComponent(CaredPersons).nativeElement;
    await answerLoad(http, []);
  });

  it('creates an account or connects an existing one', async () => {
    expect(el.querySelector('#family-phone')).toBeNull();
    await click('#account-1-open');
    await click('button[type=submit]');
    expect(el.querySelectorAll('.field__error').length).toBe(2);

    fill('#account-1-email', 'eva@b.at');
    fill('#account-1-password', 'geheim123');
    await click('button[type=submit]');
    http.expectOne({ method: 'POST', url }).flush(null, { status: 409, statusText: 'Conflict' });
    await settle();
    expect(el.querySelector('[role=alert]')?.textContent).toContain('Schon vorhanden');

    await click('#account-1-existing');
    await click('button[type=submit]');
    http.expectOne({ method: 'PUT', url }).flush(null, { status: 400, statusText: 'Bad Request' });
    await settle();
    expect(el.querySelector('[role=alert]')?.textContent).toContain('Passwort ist falsch');

    await click('button[type=submit]');
    const sent = http.expectOne({ method: 'PUT', url });
    expect(sent.request.body).toEqual({ email: 'eva@b.at', password: 'geheim123' });
    sent.flush(null, NO_CONTENT);
    await settle();
    http.expectOne('/api/requests').flush([]);
    http.expectOne('/api/conversations').flush([]);
    http.expectOne('/api/cared-persons').flush([{ ...EVA, accountEmail: 'eva@b.at' }, JOSEF]);
    await settle();
    expect(el.querySelector('#account-1-password')).toBeNull();
    expect(el.querySelector('#account-1-info')?.textContent).toContain('eva@b.at');
    expect(el.querySelector('#account-2-open')).toBeTruthy();
    expect(el.textContent).toContain('Eva ist jetzt mit Ihnen verbunden');

    // the phone number is only needed when somebody can call it
    fill('#family-phone', 'abc');
    await click('app-family-phone button');
    http.expectOne({ method: 'PUT', url: '/api/me/phone' }).flush(null, { status: 400, statusText: 'Bad Request' });
    await settle();
    expect(el.querySelector('app-family-phone [role=alert]')?.textContent).toContain('gültige Telefonnummer');
    fill('#family-phone', '0732 123456');
    await click('app-family-phone button');
    const phone = http.expectOne({ method: 'PUT', url: '/api/me/phone' });
    expect(phone.request.body).toEqual({ phone: '0732 123456' });
    phone.flush(null, NO_CONTENT);
    await settle();
    expect(el.querySelector('app-family-phone')?.textContent).toContain('wurde gespeichert');
  });
});
