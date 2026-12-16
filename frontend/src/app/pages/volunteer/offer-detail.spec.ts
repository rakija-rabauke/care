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

  describe('filter of the requests nearby', () => {
    const offer = (id: number, title: string, day: string, hour: string, distanceKm: number) => ({
      id, type: 'company', title, startsAt: `${day}T${hour}:00Z`, endsAt: `${day}T20:30:00Z`, forPerson: 'Eva',
      district: 'Linz-Urfahr', distanceKm, lat: 48.31, lng: 14.285, createdAt: '2026-12-01T09:00:00Z', updatedAt: null,
    });
    const offers = [
      offer(1, 'Frühstück', '2099-07-01', '09:59', 1),
      offer(2, 'Mittagessen', '2099-07-01', '10:00', 1),
      offer(3, 'Abendessen', '2099-07-01', '15:00', 1),
      offer(4, 'Donnerstagabend', '2099-07-02', '15:00', 1),
      offer(5, 'Fünf', '2099-07-01', '15:00', 5),
      offer(6, 'Weit weg', '2099-07-01', '15:00', 12),
    ];
    const none = { mo: [], tu: [], we: [], th: [], fr: [], sa: [], su: [] };

    const list = async (availability: object) => {
      const f = TestBed.createComponent(Nearby);
      await answerLoad(http, [], offers);
      http.expectOne('/api/me/volunteer-profile').flush({ about: '', district: 'Linz', types: [], availability });
      await settle();
      const el = f.nativeElement as HTMLElement;
      const titles = () => [...el.querySelectorAll('app-request-card h3')].map((h) => h.textContent!.trim());
      const choose = async (id: string, value: string) => {
        const select = el.querySelector<HTMLSelectElement>(`#${id}`)!;
        select.value = value;
        select.dispatchEvent(new Event('change'));
        await settle();
      };
      const click = async (selector: string) => {
        el.querySelector<HTMLElement>(selector)!.click();
        await settle();
      };
      return { el, titles, choose, click };
    };

    it('filters by distance, also further away than 5 km', async () => {
      const { titles, choose } = await list(none);
      // the start page counts the same requests as the default filter (2 km)
      expect(titles()).toHaveLength(4);
      expect(TestBed.inject(Data).nearbyCount()).toBe(4);
      await choose('radius', '5');
      expect(titles()).toHaveLength(5);
      await choose('radius', 'over');
      expect(titles()).toEqual(['Weit weg']);
    });

    it('filters by the time of day of the start', async () => {
      const { titles, choose } = await list(none);
      await choose('time', 'morning');
      expect(titles()).toEqual(['Frühstück']);
      await choose('time', 'afternoon');
      expect(titles()).toEqual(['Mittagessen']);
      await choose('time', 'evening');
      expect(titles()).toEqual(['Abendessen', 'Donnerstagabend']);
    });

    it('filters by the own availability and resets all filters', async () => {
      const { el, titles, click } = await list({ ...none, we: ['evening'] });
      expect(el.querySelector('.filter-head button')).toBeNull();
      await click('[role="switch"]');
      expect(titles()).toEqual(['Abendessen']);
      await click('.filter-head button');
      expect(titles()).toHaveLength(4);
      expect(el.querySelector('.filter-head button')).toBeNull();
    });

    it('links to the profile without an availability', async () => {
      const { el } = await list(none);
      expect(el.querySelector('[role="switch"]')).toBeNull();
      expect(el.querySelector('section a[href="/profile"]')).toBeTruthy();
    });
  });
});
