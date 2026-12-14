import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BadgeCategory } from '../../../core/badges';
import { Data } from '../../../core/data';
import { HELP_TYPE_ICON } from '../../../core/help-types';
import { TranslatePipe } from '../../../core/i18n/i18n';
import { Icon, IconName } from '../../../shared/icon/icon';
import { MilestoneBadge } from '../../../shared/milestone-badge/milestone-badge';

@Component({
  selector: 'app-profile-badges',
  imports: [RouterLink, Icon, MilestoneBadge, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './badges.html',
  styles: `
    .badge-header {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }
    .badge-header__icon {
      display: grid;
      place-items: center;
      width: 3rem;
      height: 3rem;
      border-radius: 50%;
      background: var(--type-tint);
      color: var(--type-color);
      flex-shrink: 0;
    }
    .type-hours {
      --type-color: var(--color-primary);
      --type-tint: var(--color-primary-tint);
    }
    .badge-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(5.5rem, 1fr));
      gap: var(--space-4);
      padding-top: var(--space-2);
    }
  `,
})

export class Badges {
  protected readonly data = inject(Data);

  protected iconFor(category: BadgeCategory): IconName {
    return category === 'hours' ? 'clock' : HELP_TYPE_ICON[category];
  }
}
