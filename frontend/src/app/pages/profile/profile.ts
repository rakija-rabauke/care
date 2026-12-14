import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Data } from '../../core/data';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { Role } from '../../core/mock-data';
import { FontSize, Notifications, Settings } from '../../core/settings';
import { Icon } from '../../shared/icon/icon';
import { ToggleSwitch } from '../../shared/toggle-switch/toggle-switch';
import { CaredPersons } from './cared-persons';
import { MilestoneBadge } from '../../shared/milestone-badge/milestone-badge';

@Component({
  selector: 'app-profile',
  imports: [RouterLink, CaredPersons, Icon, ToggleSwitch, TranslatePipe, MilestoneBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './profile.html',
})
export class Profile {
  protected readonly data = inject(Data);
  protected readonly settings = inject(Settings);
  private readonly i18n = inject(I18n);
  private readonly router = inject(Router);

  protected readonly sizes: { value: FontSize; key: 'profile.sizeNormal' | 'profile.sizeLarge' | 'profile.sizeXLarge'; px: string }[] = [
    { value: 'normal', key: 'profile.sizeNormal', px: '1rem' },
    { value: 'large', key: 'profile.sizeLarge', px: '1.125rem' },
    { value: 'xlarge', key: 'profile.sizeXLarge', px: '1.25rem' },
  ];
  protected readonly roles: Role[] = ['relative', 'volunteer', 'self'];
  protected readonly downloadStatus = signal('');

  protected setNotification(key: keyof Notifications, value: boolean): void {
    this.settings.notifications.update((n) => ({ ...n, [key]: value }));
  }

  protected download(): void {
    this.downloadStatus.set(this.i18n.t('profile.downloadDone'));
  }

  protected logout(): void {
    this.router.navigate(['/login']);
  }
}
