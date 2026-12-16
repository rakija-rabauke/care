import { AddressLookup } from './address-lookup';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Auth } from './auth';
import { Data } from './data';
import { CaredPerson, HelpRequest, Role } from './mock-data';
import { toIso } from './format';

export const NO_CONTENT = { status: 204, statusText: 'No Content' };
export const USER_ID = 3;

export const EVA: CaredPerson = { id: 1, name: 'Eva', relation: 'mother', address: 'Hauptstraße 12, 4040 Linz', district: 'Linz-Urfahr', accountEmail: null };
export const JOSEF: CaredPerson = { id: 2, name: 'Josef', relation: 'father', address: 'Wiener Straße 48, 4020 Linz', district: 'Linz-Bulgariplatz', accountEmail: null };

export const inDays = (days: number): string => toIso(new Date(Date.now() + days * 24 * 60 * 60 * 1000));

/** Open request for Eva in 5 days */
export const request = (change: Partial<HelpRequest> = {}): HelpRequest => ({
  id: 1, type: 'company', title: 'Spaziergang', note: '', destination: null, date: inDays(5), start: '10:00', end: '11:30',
  caredPersonId: EVA.id, forPerson: EVA.name, requester: { id: 9, name: 'James S.' }, district: EVA.district, address: EVA.address,
  distanceKm: null, helper: null, status: 'open', invited: [], rated: false, report: null, createdAt: '2026-12-01T09:00:00Z', updatedAt: null,
  ...change,
});

export function loginAs(role: Role): HttpTestingController {
  localStorage.clear();
  const user = signal({ id: USER_ID, email: 'x@b.at', role, fullName: 'Max Muster', approved: true, hasProfile: true });
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClientTesting(),
      { provide: Auth, useValue: { user, approved: () => true, isOrganisation: () => false, isAdmin: () => false, fetchMe: async () => undefined } },
      { provide: AddressLookup, useValue: { find: async () => null } },
    ],
  });
  return TestBed.inject(HttpTestingController);
}

/** Lets promises and timers finish and renders again */
export const settle = async (): Promise<void> => {
  await new Promise((r) => setTimeout(r));
  TestBed.tick();
};

/** Answers the requests that load the data of a user*/
export async function answerLoad(http: HttpTestingController, requests: HelpRequest[], nearby: unknown[] = [], chats: unknown[] = []): Promise<void> {
  const role = TestBed.inject(Data).role();
  TestBed.tick();
  await settle();
  http.expectOne('/api/requests').flush(requests);
  if (role !== 'self') http.expectOne('/api/conversations').flush(chats);
  if (role === 'relative') {
    http.expectOne('/api/cared-persons').flush([EVA, JOSEF]);
  } else if (role === 'volunteer') {
    http.expectOne('/api/nearby?radiusKm=50').flush(nearby);
    http.expectOne('/api/me/stats').flush({ points: 30, visits: { company: 2, escort: 1, everyday: 0 }, hours: 4.5 });
  }
  await settle();
}
