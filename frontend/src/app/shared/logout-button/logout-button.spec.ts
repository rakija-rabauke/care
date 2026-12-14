import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Auth } from '../../core/auth';
import { LogoutButton } from './logout-button';

describe('LogoutButton', () => {
  const setup = async (logout: () => Promise<void>) => {
    const auth = { logout: vi.fn(logout) };
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: Auth, useValue: auth }] });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const f = TestBed.createComponent(LogoutButton);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    const click = async (selector: string) => {
      el.querySelector<HTMLButtonElement>(selector)!.click();
      await f.whenStable();
    };
    return { auth, navigate, el, click };
  };

  it('asks first and stays signed in on cancel', async () => {
    const { auth, el, click } = await setup(async () => {});
    await click('.ask');
    expect(el.querySelector('.question')).toBeTruthy();
    await click('.btn--primary');
    expect(el.querySelector('.ask')).toBeTruthy();
    expect(auth.logout).not.toHaveBeenCalled();
  });

  it('signs out after the confirmation', async () => {
    const { auth, navigate, click } = await setup(async () => {});
    await click('.ask');
    await click('.confirm');
    expect(auth.logout).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  it('shows an error if signing out fails', async () => {
    const { navigate, el, click } = await setup(() => Promise.reject(new Error()));
    await click('.ask');
    await click('.confirm');
    expect(el.querySelector('[role=alert]')).toBeTruthy();
    expect(navigate).not.toHaveBeenCalled();
  });
});
