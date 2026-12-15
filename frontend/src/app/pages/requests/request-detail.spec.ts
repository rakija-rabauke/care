import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { NO_CONTENT, answerLoad, inDays, loginAs, request, settle } from '../../core/data.testing';
import { HelpRequest } from '../../core/mock-data';
import { MyRequests } from './my-requests';
import { RequestDetail } from './request-detail';

const ISABELLA = { id: 7, name: 'Isabella M.' };

describe('RequestDetail', () => {
  let http: HttpTestingController;

  beforeEach(() => (http = loginAs('relative')));

  const open = async (r: HelpRequest) => {
    const f = TestBed.createComponent(RequestDetail);
    f.componentRef.setInput('id', r.id);
    await answerLoad(http, [r]);
    const el = f.nativeElement as HTMLElement;
    const click = async (selector: string) => {
      el.querySelector<HTMLElement>(selector)!.click();
      await settle();
    };
    return { el, click };
  };

  it('withdraws a confirmed request only after the question', async () => {
    const confirmed = request({ status: 'confirmed', helper: ISABELLA });
    const { el, click } = await open(confirmed);
    await click('.confirm__ask');
    expect(el.querySelector('.confirm__question')?.textContent).toContain('Isabella M. hat schon zugesagt');
    http.expectNone('/api/requests/1/cancel');
    await click('.confirm__yes');
    http.expectOne({ method: 'POST', url: '/api/requests/1/cancel' }).flush(null, NO_CONTENT);
    await answerLoad(http, [{ ...confirmed, status: 'cancelled' }]);
    expect(el.querySelector('#cancelled')).toBeTruthy();
    expect(el.querySelector('app-confirm-button')).toBeNull();

    const list = TestBed.createComponent(MyRequests);
    await settle();
    expect((list.nativeElement as HTMLElement).textContent).toContain('Zurückgezogene Anfragen (1)');
  });

  it('shows suggestions for an open request and invites a helper', async () => {
    const { el, click } = await open(request());
    http.expectOne('/api/requests/1/suggestions').flush([{ ...ISABELLA, distanceKm: 1.1, district: 'Linz-Urfahr', rating: 4.5, reviewCount: 2 }]);
    await settle();
    expect(el.querySelector('app-helper-card')?.textContent).toContain('1,1 km');
    expect(el.querySelector('app-helper-card')?.textContent).toContain('4,5 von 5 Sternen (2)');
    await click('app-helper-card button');
    http.expectOne({ method: 'PUT', url: '/api/requests/1/invitations/7' }).flush(null, NO_CONTENT);
    await answerLoad(http, [request({ invited: [7] })]);
    expect(el.querySelector('app-helper-card')?.textContent).toContain('Angefragt');
    // a new load of the request does not load the suggestions again
    http.expectNone('/api/requests/1/suggestions');
  });

  it('tells the user if the backend refuses', async () => {
    const { el, click } = await open(request());
    await click('.confirm__ask');
    await click('.confirm__yes');
    http.expectOne('/api/requests/1/cancel').flush(null, { status: 409, statusText: 'Conflict' });
    await settle();
    expect(el.querySelector('[role=alert]')).toBeTruthy();
    expect(el.querySelector('#cancelled')).toBeNull();
  });

  it('does not offer it for past visits', async () => {
    const { el } = await open(request({ status: 'done', date: inDays(-3), helper: ISABELLA }));
    expect(el.querySelector('app-confirm-button')).toBeNull();
  });

  it('shows the report of the volunteer and asks for a rating', async () => {
    const report = { tookPlace: true, mood: 'mixed', food: 'enough', comment: 'Eva war müde.' } as const;
    const { el } = await open(request({ status: 'done', date: inDays(-3), helper: ISABELLA, report }));
    expect(el.textContent).toContain('Bericht von Isabella M.');
    expect(el.textContent).toContain('Wechselhaft');
    expect(el.textContent).toContain('Eva war müde.');
    expect(el.querySelector('a[href^="/rate"]')).toBeTruthy();
  });

  it('asks for a rating only once', async () => {
    const { el } = await open(request({ status: 'done', date: inDays(-3), helper: ISABELLA, rated: true }));
    expect(el.querySelector('a[href^="/rate"]')).toBeNull();
  });
});
