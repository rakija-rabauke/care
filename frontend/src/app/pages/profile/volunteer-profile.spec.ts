import { TestBed } from '@angular/core/testing';
import { AddressLookup } from '../../core/address-lookup';
import { Auth } from '../../core/auth';
import { NO_CONTENT, answerLoad, loginAs, settle } from '../../core/data.testing';
import { VolunteerProfileForm } from './volunteer-profile';

describe('VolunteerProfileForm', () => {
  it('needs address, district and type of help for the first time', async () => {
    const http = loginAs('volunteer');
    const user = TestBed.inject(Auth).user as unknown as { update: (change: (u: object) => object) => void };
    user.update((u) => ({ ...u, hasProfile: false }));
    const el = TestBed.createComponent(VolunteerProfileForm).nativeElement as HTMLElement;
    await answerLoad(http, []);
    http.expectOne('/api/me/volunteer-profile').flush(null);
    await settle();
    const type = async (id: string, value: string) => {
      const input = el.querySelector<HTMLInputElement>(id)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      await settle();
    };
    const click = async (selector: string) => {
      el.querySelector<HTMLElement>(selector)!.click();
      await settle();
    };

    await click('button[type=submit]');
    expect(el.querySelectorAll('.field__error').length).toBe(3);

    await type('#volunteer-address', 'Hauptplatz 1, 4020 Linz');
    await type('#volunteer-district', 'Linz');
    await click('#volunteer-types');
    await click('button[type=submit]');
    const req = http.expectOne({ method: 'PUT', url: '/api/me/volunteer-profile' });
    expect(req.request.body).toMatchObject({ address: 'Hauptplatz 1, 4020 Linz', district: 'Linz', types: ['company'] });
    req.flush(null, NO_CONTENT);
    await answerLoad(http, []);
    expect(el.querySelector('[role=status]')?.textContent).toContain('gespeichert');
    expect(el.querySelector<HTMLInputElement>('#volunteer-address')!.value).toBe('');
  });

  it('fills in the district from a new address, and keeps a district changed by hand', async () => {
    const http = loginAs('volunteer');
    vi.spyOn(TestBed.inject(AddressLookup), 'find').mockResolvedValue({ label: 'Hauptstraße 10, 4040 Linz', district: 'Linz-Harbach' });
    const el = TestBed.createComponent(VolunteerProfileForm).nativeElement as HTMLElement;
    await answerLoad(http, []);
    http.expectOne('/api/me/volunteer-profile').flush({
      about: '', address: null, district: 'Linz-Mitte', types: ['company'],
      availability: { mo: [], tu: [], we: [], th: [], fr: [], sa: [], su: [] },
    });
    await settle();
    expect(el.textContent).toContain('Linz-Mitte');

    const address = el.querySelector<HTMLInputElement>('#volunteer-address')!;
    address.value = 'Hauptstraße 10, 4040 Linz';
    address.dispatchEvent(new Event('input'));
    address.dispatchEvent(new Event('blur'));
    await settle();
    const district = el.querySelector<HTMLInputElement>('#volunteer-district')!;
    expect(district.value).toBe('Linz-Harbach');
    expect(el.textContent).toContain('Gefunden: Hauptstraße 10, 4040 Linz');

    district.value = 'Linz-Urfahr';
    district.dispatchEvent(new Event('input'));
    el.querySelector<HTMLElement>('button[type=submit]')!.click();
    await settle();
    const req = http.expectOne({ method: 'PUT', url: '/api/me/volunteer-profile' });
    expect(req.request.body).toMatchObject({ address: 'Hauptstraße 10, 4040 Linz', district: 'Linz-Urfahr' });
    req.flush(null, NO_CONTENT);
    await answerLoad(http, []);
    expect(el.querySelector('[role=status]')?.textContent).toContain('ab Linz-Urfahr gesucht');
    expect(el.textContent).toContain('Ihr Ort für Anfragen in der Nähe: Linz-Urfahr');
  });
});
