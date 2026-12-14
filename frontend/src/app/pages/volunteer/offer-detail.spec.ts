import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Auth } from '../../core/auth';
import { Data } from '../../core/data';
import { OfferDetail } from './offer-detail';

describe('OfferDetail', () => {
  beforeEach(() => {
    localStorage.clear();
    const user = signal({ id: 3, email: 'i@b.at', role: 'volunteer', fullName: 'Isabella M.', approved: true });
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: Auth, useValue: { user, isOrganisation: () => false } }],
    });
  });

  const open = async (id: number) => {
    const f = TestBed.createComponent(OfferDetail);
    f.componentRef.setInput('id', id);
    await f.whenStable();
    return { f, el: f.nativeElement as HTMLElement };
  };

  it('cancels an accepted visit after the question and opens the request again', async () => {
    const data = TestBed.inject(Data);
    const { f, el } = await open(1);
    el.querySelector<HTMLElement>('.confirm__ask')!.click();
    await f.whenStable();
    expect(data.request(1)?.helperId).toBe('isabella');
    el.querySelector<HTMLElement>('.confirm__yes')!.click();
    await f.whenStable();
    expect(data.request(1)).toMatchObject({ helperId: null, status: 'open' });
    expect(data.visitsOfUser().some((r) => r.id === 1)).toBe(false);
    expect(data.openNearby().some((r) => r.id === 1)).toBe(true);
    expect(el.querySelector('#withdrawn')).toBeTruthy();
    expect(el.textContent).not.toContain('Hauptstraße 12');
  });

  it('does not allow it less than 24 hours before', async () => {
    const data = TestBed.inject(Data);
    const { el } = await open(20);
    expect(el.querySelector('app-confirm-button')).toBeNull();
    expect(el.textContent).toContain('weniger als 24 Stunden');
    data.withdraw(20);
    expect(data.request(20)?.helperId).toBe('isabella');
  });
});
