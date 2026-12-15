import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Data } from '../../core/data';
import { NO_CONTENT, USER_ID, answerLoad, inDays, loginAs, request, settle } from '../../core/data.testing';
import { HelpRequest } from '../../core/mock-data';
import { Nearby } from './nearby';
import { OfferDetail } from './offer-detail';

const ME = { id: USER_ID, name: 'Max M.' };
const open = request({ address: null, distanceKm: 1.1 });

describe('OfferDetail', () => {
  let http: HttpTestingController;

  beforeEach(() => (http = loginAs('volunteer')));

  const show = async (r: HelpRequest) => {
    const f = TestBed.createComponent(OfferDetail);
    f.componentRef.setInput('id', r.id);
    TestBed.inject(Data);
    await answerLoad(http, r.helper ? [r] : []);
    http.expectOne(`/api/requests/${r.id}`).flush(r);
    await settle();
    const el = f.nativeElement as HTMLElement;
    const click = async (selector: string) => {
      el.querySelector<HTMLElement>(selector)!.click();
      await settle();
    };
    return { el, click };
  };

  it('accepts a request and opens the confirmation', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const { el, click } = await show(open);
    expect(el.textContent).toContain('ca. 1,1 km entfernt');
    await click('aside .btn--primary');
    http.expectOne({ method: 'POST', url: '/api/nearby/1/accept' }).flush(null, NO_CONTENT);
    await answerLoad(http, []);
    expect(navigate).toHaveBeenCalledWith(['/nearby', 1, 'accepted']);
  });

  it('goes back to the list if somebody else was faster', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const { click } = await show(open);
    await click('aside .btn--primary');
    http.expectOne('/api/nearby/1/accept').flush(null, { status: 409, statusText: 'Conflict' });
    await settle();
    expect(navigate).toHaveBeenCalledWith(['/nearby'], { queryParams: { taken: 1 } });
  });

  it('cancels an accepted visit after the question', async () => {
    const { el, click } = await show(request({ status: 'confirmed', helper: ME, distanceKm: 1.1 }));
    expect(el.textContent).toContain('Hauptstraße 12');
    await click('.confirm__ask');
    http.expectNone('/api/nearby/1/accept');
    await click('.confirm__yes');
    http.expectOne({ method: 'DELETE', url: '/api/nearby/1/accept' }).flush(null, NO_CONTENT);
    await answerLoad(http, []);
    http.expectOne('/api/requests/1').flush(open);
    await settle();
    expect(el.querySelector('#withdrawn')).toBeTruthy();
    expect(el.textContent).not.toContain('Hauptstraße 12');
  });

  it('does not allow it less than 24 hours before', async () => {
    const { el } = await show(request({ status: 'confirmed', helper: ME, distanceKm: 1.1, date: inDays(0), start: '23:59' }));
    expect(el.querySelector('app-confirm-button')).toBeNull();
    expect(el.textContent).toContain('weniger als 24 Stunden');
  });

  it('offers the report after the visit', async () => {
    const { el } = await show(request({ helper: ME, status: 'done', date: inDays(-3) }));
    expect(el.querySelector('aside a[href="/rate/1"]')).toBeTruthy();
  });

  it('lists the requests nearby in Austrian time and within the radius', async () => {
    const f = TestBed.createComponent(Nearby);
    const offer = {
      id: 1, type: 'company', title: 'Nah', startsAt: '2099-07-01T22:30:00Z', endsAt: '2099-07-01T23:30:00Z', forPerson: 'Eva',
      district: 'Linz-Urfahr', distanceKm: 1.1, lat: 48.31, lng: 14.285, createdAt: '2026-12-01T09:00:00Z', updatedAt: null,
    };
    await answerLoad(http, [], [offer, { ...offer, id: 2, title: 'Weit weg', distanceKm: 3.9 }]);
    expect(TestBed.inject(Data).openNearby()[0]).toMatchObject({ date: '2099-07-02', start: '00:30', end: '01:30', area: [48.31, 14.285] });
    const text = (f.nativeElement as HTMLElement).textContent;
    expect(text).toContain('Nah');
    expect(text).not.toContain('Weit weg');
    expect(text).toContain('30 Punkte · 3 Besuche');
  });
});
