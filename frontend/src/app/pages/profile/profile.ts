import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../../core/auth';
import { Data } from '../../core/data';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { FontSize, Notifications, Settings } from '../../core/settings';
import { Icon } from '../../shared/icon/icon';
import { LogoutButton } from '../../shared/logout-button/logout-button';
import { ToggleSwitch } from '../../shared/toggle-switch/toggle-switch';
import { CaredPersons } from './cared-persons';
import { VolunteerProfileForm } from './volunteer-profile';
import { MilestoneBadge } from '../../shared/milestone-badge/milestone-badge';

@Component({
  selector: 'app-profile',
  imports: [NgTemplateOutlet, RouterLink, CaredPersons, VolunteerProfileForm, Icon, LogoutButton, ToggleSwitch, TranslatePipe, MilestoneBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class Profile {
  protected readonly auth = inject(Auth);
  protected readonly data = inject(Data);
  protected readonly settings = inject(Settings);
  private readonly i18n = inject(I18n);

  protected readonly sizes: { value: FontSize; key: 'profile.sizeSmall' | 'profile.sizeNormal' | 'profile.sizeLarge' | 'profile.sizeXLarge'; px: string }[] = [
    { value: 'small', key: 'profile.sizeSmall', px: 'max(0.875rem, 14px)' },
    { value: 'normal', key: 'profile.sizeNormal', px: '1rem' },
    { value: 'large', key: 'profile.sizeLarge', px: '1.125rem' },
    { value: 'xlarge', key: 'profile.sizeXLarge', px: '1.25rem' },
  ];
  protected readonly downloadStatus = signal('');
  /** These roles have only the personal data card on the left, so the account card fills that column. */
  protected readonly accountCardLeft = computed(() => {
    const role = this.auth.user()?.role;
    return role === 'admin' || role === 'self' || role === 'organisation';
  });

  protected setNotification(key: keyof Notifications, value: boolean): void {
    this.settings.notifications.update((n) => ({ ...n, [key]: value }));
  }

  protected download(): void {
    this.downloadStatus.set(this.i18n.t('profile.downloadDone'));
  }
}
