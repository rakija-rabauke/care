import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { Admin } from '../../core/admin';
import { Auth } from '../../core/auth';
import { Data } from '../../core/data';
import { TranslatePipe } from '../../core/i18n/i18n';
import { TranslationKey } from '../../core/i18n/translations';
import { Icon, IconName } from '../../shared/icon/icon';
import { LanguageSwitch } from '../../shared/language-switch/language-switch';
import { Logo } from '../../shared/logo/logo';

interface NavItem {
  path: string;
  key: TranslationKey;
  icon: IconName;
  exact: boolean;
}

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, Icon, Logo, LanguageSwitch, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './header.html',
  styleUrl: './header.scss',
  host: { '(document:keydown.escape)': 'closeMenu(true)' },
})
export class Header {
  protected readonly menuOpen = signal(false);
  private readonly menuButton = viewChild<ElementRef<HTMLButtonElement>>('menuButton');

  protected readonly data = inject(Data);
  private readonly auth = inject(Auth);
  private readonly admin = inject(Admin);

  protected unread(path: string): number {
    return path === '/messages' ? this.data.unreadMessages() : path === '/admin/messages' ? this.admin.unread() : 0;
  }

  /**
   * Volunteers find their requests under /nearby.
   * The person with dementia gets a reduced navigation: only start page, calendar and profile.
   */
  protected readonly items = computed<NavItem[]>(() => {
    if (!this.auth.user()) {
      return [{ path: '/login', key: 'page.login', icon: 'user', exact: true }];
    }
    const profile: NavItem = { path: '/profile', key: 'nav.profile', icon: 'user', exact: false };
    const messages: NavItem = { path: '/messages', key: 'nav.messages', icon: 'chat', exact: false };
    const content: NavItem[] = [
      { path: '/manage/training', key: 'nav.training', icon: 'award', exact: false },
      { path: '/manage/faqs', key: 'nav.faqs', icon: 'clipboard', exact: false },
    ];
    const activities: NavItem = { path: '/manage/activities', key: 'nav.activities', icon: 'calendar', exact: false };
    if (this.auth.isAdmin()) {
      return [
        { path: '/admin/users', key: 'nav.users', icon: 'users', exact: false },
        { path: '/admin/messages', key: 'nav.messages', icon: 'chat', exact: false },
        activities,
        ...content,
        profile,
      ];
    }
    if (this.auth.isOrganisation()) {
      if (!this.auth.approved()) return [{ path: '/pending', key: 'nav.start', icon: 'home', exact: true }, messages, profile];
      return [
        activities,
        { path: '/manage/certificates', key: 'nav.certificates', icon: 'shield', exact: false },
        ...content,
        messages,
        profile,
      ];
    }
    if (this.data.role() === 'self') {
      return [
        { path: '/', key: 'nav.start', icon: 'home', exact: true },
        { path: '/calendar', key: 'nav.calendar', icon: 'calendar', exact: false },
        profile,
      ];
    }
    // volunteers see requests after their approval
    const requests: NavItem[] = this.auth.approved()
      ? [{ path: this.data.role() === 'volunteer' ? '/nearby' : '/requests', key: 'nav.requests', icon: 'clipboard', exact: false }]
      : [];
    return [
      { path: '/', key: 'nav.start', icon: 'home', exact: true },
      ...requests,
      { path: '/calendar', key: 'nav.calendar', icon: 'calendar', exact: false },
      messages,
      profile,
    ];
  });

  /** Where "Cancel" goes, or null when the current page is not a form page (route data `formExit`). */
  protected readonly formExit = signal<string | null>(null);

  constructor() {
    // After every navigation: close the menu and check whether we are on a form page
    const router = inject(Router);
    router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.menuOpen.set(false);
        this.formExit.set(this.deepestRoute(router.routerState.snapshot.root).data['formExit'] ?? null);
      });
  }

  private deepestRoute(route: ActivatedRouteSnapshot): ActivatedRouteSnapshot {
    return route.firstChild ? this.deepestRoute(route.firstChild) : route;
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(returnFocus = false): void {
    if (!this.menuOpen()) return;
    this.menuOpen.set(false);
    if (returnFocus) this.menuButton()?.nativeElement.focus();
  }
}
