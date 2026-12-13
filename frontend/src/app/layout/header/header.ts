import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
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

  /** Volunteers find their requests under /nearby. */
  protected readonly items = computed<NavItem[]>(() => [
    { path: '/', key: 'nav.start', icon: 'home', exact: true },
    {
      path: this.data.role() === 'volunteer' ? '/nearby' : '/requests',
      key: 'nav.requests',
      icon: 'clipboard',
      exact: false,
    },
    { path: '/calendar', key: 'nav.calendar', icon: 'calendar', exact: false },
    { path: '/messages', key: 'nav.messages', icon: 'chat', exact: false },
    { path: '/profile', key: 'nav.profile', icon: 'user', exact: false },
  ]);

  constructor() {
    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.menuOpen.set(false));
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
