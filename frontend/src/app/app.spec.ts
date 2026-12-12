import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { I18n } from './core/i18n/i18n';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render skip link, header, main and footer', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.skip-link')?.textContent).toContain('Zum Inhalt springen');
    expect(el.querySelector('nav#main-nav')).toBeTruthy();
    expect(el.querySelector('main#content')).toBeTruthy();
    expect(el.querySelector('footer')).toBeTruthy();
  });

  it('should switch the language and set <html lang>', async () => {
    const fixture = TestBed.createComponent(App);
    TestBed.inject(I18n).lang.set('en');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.documentElement.lang).toBe('en');
    expect((fixture.nativeElement as HTMLElement).querySelector('.skip-link')?.textContent).toContain('Skip to content');
  });
});
