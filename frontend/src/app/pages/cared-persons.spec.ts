import { HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { answerLoad, inDays, loginAs, request, settle } from '../core/data.testing';
import { Calendar } from './calendar/calendar';
import { CaredPersons } from './profile/cared-persons';
import { NewRequest } from './requests/new-request';
import { Start } from './start/start';

describe('Several cared persons per relative', () => {
  let http: HttpTestingController;
  const requests = [
    request({ id: 1, date: inDays(0) }),
    request({ id: 2, date: inDays(0), caredPersonId: 2, forPerson: 'Josef' }),
  ];

  beforeEach(() => (http = loginAs('relative')));

  const el = (f: ComponentFixture<unknown>) => f.nativeElement as HTMLElement;
  const click = async (f: ComponentFixture<unknown>, selector: string) => {
    el(f).querySelector<HTMLElement>(selector)!.click();
    await settle();
  };
  const fill = (f: ComponentFixture<unknown>, id: string, value: string, event = 'input') => {
    const field = el(f).querySelector<HTMLInputElement>(id)!;
    field.value = value;
    field.dispatchEvent(new Event(event));
  };

  it('adds a person in the profile, but only with complete data', async () => {
    const f = TestBed.createComponent(CaredPersons);
    await answerLoad(http, []);
    await click(f, '#person-add');
    await click(f, 'button[type=submit]');
    expect(el(f).querySelectorAll('.field__error').length).toBe(4);

    fill(f, '#person-name', 'Rosa');
    fill(f, '#person-relation', 'neighbour', 'change');
    fill(f, '#person-address', 'Gibt es nicht 1');
    fill(f, '#person-district', 'Linz-Mitte');
    const url = { method: 'POST', url: '/api/cared-persons' };
    await click(f, 'button[type=submit]');
    http.expectOne(url).flush(null, { status: 400, statusText: 'Bad Request' });
    await settle();
    expect(el(f).querySelector('[role=alert]')?.textContent).toContain('Adresse wurde nicht gefunden');

    fill(f, '#person-address', 'Testweg 1, 4020 Linz');
    await click(f, 'button[type=submit]');
    const sent = http.expectOne(url);
    expect(sent.request.body).toEqual({ name: 'Rosa', relation: 'neighbour', address: 'Testweg 1, 4020 Linz', district: 'Linz-Mitte' });
    sent.flush({});
    await answerLoad(http, []);
    expect(el(f).querySelector('form')).toBeNull();
    expect(el(f).querySelector('.verified')?.textContent).toContain('Rosa wurde hinzugefügt');
  });

  it('creates a request for the chosen person', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const f = TestBed.createComponent(NewRequest);
    await answerLoad(http, []);
    await click(f, '#field-type');
    await click(f, '.actions .btn--primary');
    expect(el(f).querySelector('#field-person-error')).toBeTruthy();

    el(f).querySelectorAll<HTMLInputElement>('input[name=person]')[1].click();
    await click(f, '.actions .btn--primary');
    expect(el(f).querySelector('.notice')?.textContent).toContain('Wiener Straße 48');

    fill(f, '#field-title', 'Schach');
    fill(f, '#field-date', inDays(3));
    fill(f, '#field-start', '9:00');
    fill(f, '#field-end', '10:00');
    await click(f, '.actions .btn--primary');
    await click(f, '.actions .btn--primary');
    const url = { method: 'POST', url: '/api/requests' };
    const sent = http.expectOne(url);
    expect(sent.request.body).toEqual({
      caredPersonId: 2, type: 'company', title: 'Schach', date: inDays(3), start: '09:00', end: '10:00', note: '', destination: null,
    });
    // invalid input leads back to step 2
    sent.flush(null, { status: 400, statusText: 'Bad Request' });
    await settle();
    expect(el(f).querySelector('#field-title')).toBeTruthy();
    expect(el(f).querySelector('[role=alert]')).toBeTruthy();

    await click(f, '.actions .btn--primary');
    await click(f, '.actions .btn--primary');
    http.expectOne(url).flush({ id: 5 });
    await answerLoad(http, []);
    expect(navigate).toHaveBeenCalledWith(['/requests', 5], { queryParams: { sent: 1 } });
  });

  it('filters the calendar by person in list and month view', async () => {
    const f = TestBed.createComponent(Calendar);
    await answerLoad(http, requests);
    const chips = () => [...el(f).querySelectorAll<HTMLElement>('.chip')];
    expect(chips().map((c) => c.textContent?.trim())).toEqual(['Alle', 'Eva', 'Josef']);

    for (const [view, item] of [[1, 'app-visit-card'], [2, '.cal-event']] as const) {
      await click(f, `.segmented button:nth-child(${view})`);
      chips()[0].click();
      await f.whenStable();
      const all = el(f).querySelectorAll(item).length;
      chips()[2].click();
      await f.whenStable();
      const visits = [...el(f).querySelectorAll(item)];
      expect(visits.length).toBeGreaterThan(0);
      expect(visits.length).toBeLessThan(all);
      expect(visits.every((v) => v.textContent?.includes('Für Josef'))).toBe(true);
    }
  });

  it('shows the visits of every day clicked in the month view', async () => {
    const f = TestBed.createComponent(Calendar);
    await answerLoad(http, requests);
    await click(f, '.segmented button:nth-child(2)');
    const days = [...el(f).querySelectorAll<HTMLElement>('td .cal-day')];
    expect(days.length).toBe(el(f).querySelectorAll('td').length);
    const cards = () => el(f).querySelectorAll('.cal-details app-visit-card').length;

    await click(f, 'td.is-today .cal-day');
    expect(el(f).querySelector('td.is-today .cal-day')?.getAttribute('aria-pressed')).toBe('true');
    expect(el(f).querySelectorAll('.cal-details h3[id]').length).toBe(1);
    expect(cards()).toBe(2);

    days.find((d) => !d.closest('td')!.querySelector('.cal-event'))!.click();
    await settle();
    expect(cards()).toBe(0);
    expect(el(f).querySelector('.cal-details')?.textContent).toContain('An diesem Tag sind keine Besuche geplant');

    await click(f, '.cal-nav__btn');
    expect(el(f).querySelector('td.is-selected')).toBeNull();
  });

  it('shows no person filter to volunteers', async () => {
    TestBed.resetTestingModule();
    http = loginAs('volunteer');
    const f = TestBed.createComponent(Calendar);
    await answerLoad(http, requests);
    expect(el(f).querySelector('.chip')).toBeNull();
  });

  it('names all persons on the start page', async () => {
    const f = TestBed.createComponent(Start);
    await answerLoad(http, requests);
    expect(el(f).querySelector('#next-visits')?.textContent).toContain('Eva und Josef');
    expect(el(f).querySelector('app-visit-card')?.textContent).toContain('Für Eva');
  });
});
