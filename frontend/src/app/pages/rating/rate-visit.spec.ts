import { TestBed } from '@angular/core/testing';
import { NO_CONTENT, USER_ID, answerLoad, inDays, loginAs, request, settle } from '../../core/data.testing';
import { Role } from '../../core/mock-data';
import { RateVisit } from './rate-visit';

describe('RateVisit', () => {
  const visit = request({ status: 'done', date: inDays(-3), helper: { id: USER_ID, name: 'Max M.' } });

  const open = async (role: Role) => {
    const http = loginAs(role);
    const f = TestBed.createComponent(RateVisit);
    f.componentRef.setInput('id', 1);
    await answerLoad(http, [visit]);
    const el = f.nativeElement as HTMLElement;
    const click = async (selector: string) => {
      el.querySelector<HTMLElement>(selector)!.click();
      await settle();
    };
    return { http, el, click };
  };

  it('saves the rating of the family', async () => {
    const { http, el, click } = await open('relative');
    await click('app-star-rating input[value="4"]');
    await click('.chip input');
    await click('button[type=submit]');
    const req = http.expectOne({ method: 'POST', url: '/api/requests/1/rating' });
    expect(req.request.body).toMatchObject({ stars: 4, good: ['punctual'], comment: '' });
    req.flush(null, NO_CONTENT);
    await answerLoad(http, [{ ...visit, rated: true }]);
    expect(el.querySelector('form')).toBeNull();
  });

  it('saves the report of the volunteer and keeps the form after an error', async () => {
    const { http, el, click } = await open('volunteer');
    await click('app-star-rating input[value="5"]');
    await click('input[name="mood"]');
    await click('button[type=submit]');
    const req = http.expectOne({ method: 'POST', url: '/api/requests/1/report' });
    expect(req.request.body).toEqual({ tookPlace: true, stars: 5, mood: 'good', food: null, comment: '' });
    req.flush(null, { status: 500, statusText: 'Error' });
    await settle();
    expect(el.querySelector('[role=alert]')).toBeTruthy();
    expect(el.querySelector('form')).toBeTruthy();
  });
});
