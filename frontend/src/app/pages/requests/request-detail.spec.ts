import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Data } from '../../core/data';
import { MyRequests } from './my-requests';
import { RequestDetail } from './request-detail';

describe('RequestDetail', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  const open = async (id: number) => {
    const f = TestBed.createComponent(RequestDetail);
    f.componentRef.setInput('id', id);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    const click = async (selector: string) => {
      el.querySelector<HTMLElement>(selector)!.click();
      await f.whenStable();
    };
    return { el, click };
  };

  it('withdraws a confirmed request only after the question', async () => {
    const data = TestBed.inject(Data);
    const { el, click } = await open(1);
    await click('.confirm__ask');
    expect(el.querySelector('.confirm__question')?.textContent).toContain('Isabella M. hat schon zugesagt');
    expect(data.request(1)?.status).toBe('confirmed');
    await click('.confirm__yes');
    expect(data.request(1)?.status).toBe('cancelled');
    expect(el.querySelector('#cancelled')).toBeTruthy();
    expect(el.querySelector('app-confirm-button')).toBeNull();
    expect(data.visitsOfUser().some((r) => r.id === 1)).toBe(false);

    const list = TestBed.createComponent(MyRequests);
    await list.whenStable();
    expect((list.nativeElement as HTMLElement).textContent).toContain('Zurückgezogene Anfragen (1)');
  });

  it('removes a withdrawn request from the requests nearby', () => {
    const data = TestBed.inject(Data);
    expect(data.openNearby().some((r) => r.id === 2)).toBe(true);
    data.cancel(2);
    expect(data.openNearby().some((r) => r.id === 2)).toBe(false);
  });

  it('does not offer it for past visits', async () => {
    const { el } = await open(5);
    expect(el.querySelector('app-confirm-button')).toBeNull();
  });
});
