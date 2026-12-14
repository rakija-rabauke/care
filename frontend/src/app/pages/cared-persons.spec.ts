import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Data } from '../core/data';
import { CaredPersons } from './profile/cared-persons';
import { NewRequest } from './requests/new-request';
import { Start } from './start/start';

describe('Several cared persons per relative', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  const el = (f: ComponentFixture<unknown>) => f.nativeElement as HTMLElement;
  const click = async (f: ComponentFixture<unknown>, selector: string) => {
    el(f).querySelector<HTMLElement>(selector)!.click();
    await f.whenStable();
  };

  it('adds a person in the profile, but only with complete data', async () => {
    const data = TestBed.inject(Data);
    const before = data.caresFor().length;
    const f = TestBed.createComponent(CaredPersons);
    await f.whenStable();
    await click(f, '#person-add');
    await click(f, 'button[type=submit]');
    expect(el(f).querySelectorAll('.field__error').length).toBe(4);
    expect(data.caresFor().length).toBe(before);

    const fill = (id: string, value: string, event: string) => {
      const field = el(f).querySelector<HTMLInputElement>(id)!;
      field.value = value;
      field.dispatchEvent(new Event(event));
    };
    fill('#person-name', 'Rosa', 'input');
    fill('#person-relation', 'neighbour', 'change');
    fill('#person-address', 'Testweg 1, 4020 Linz', 'input');
    fill('#person-district', 'Linz-Mitte', 'input');
    await click(f, 'button[type=submit]');
    expect(data.caresFor().at(-1)).toMatchObject({ name: 'Rosa', relation: 'neighbour', district: 'Linz-Mitte' });
    expect(el(f).querySelector('ul')?.textContent).toContain('Rosa');
  });

  it('requires choosing a person for a new request', async () => {
    const f = TestBed.createComponent(NewRequest);
    await f.whenStable();
    await click(f, '#field-type');
    await click(f, '.actions .btn--primary');
    expect(el(f).querySelector('#field-person-error')).toBeTruthy();

    el(f).querySelectorAll<HTMLInputElement>('input[name=person]')[1].click();
    await click(f, '.actions .btn--primary');
    expect(el(f).querySelector('.notice')?.textContent).toContain('Wiener Straße 48');
  });

  it('creates the request with the data of the chosen person', () => {
    const data = TestBed.inject(Data);
    const person = data.caresFor()[1];
    const id = data.createRequest({ type: 'company', title: 'Test', date: '2026-12-20', start: '10:00', end: '11:00', note: '', person });
    expect(data.request(id)).toMatchObject({ forPerson: 'Josef', address: person.address, district: person.district });
  });

  it('names all persons on the start page', async () => {
    const f = TestBed.createComponent(Start);
    await f.whenStable();
    expect(el(f).querySelector('#next-visits')?.textContent).toContain('Eva und Josef');
    expect(el(f).querySelector('app-visit-card')?.textContent).toContain('Für Eva');
  });
});
