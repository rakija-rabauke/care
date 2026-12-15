import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Messages } from './messages';

describe('Messages', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  const heading = async (id: string) => {
    const f = TestBed.createComponent(Messages);
    f.componentRef.setInput('id', id);
    await f.whenStable();
    return (f.nativeElement as HTMLElement).querySelector('#conversation')!;
  };

  it('does not link the team, which has no profile', async () => {
    const h1 = await heading('team');
    expect(h1.textContent).toContain('C.A.R.E. Team');
    expect(h1.querySelector('a')).toBeNull();
  });
});
