import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { initials } from '../../core/format';
import { TranslatePipe } from '../../core/i18n/i18n';
import { HelperSummary } from '../../core/mock-data';
import { Icon } from '../icon/icon';

@Component({
  selector: 'app-helper-card',
  imports: [Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card stack stack--s helper">
      <div class="helper__head">
        <span class="avatar" aria-hidden="true">{{ initials(helper().name) }}</span>
        <div class="stack stack--s helper__name">
          <h3>{{ helper().name }}</h3>
          <span class="verified"><app-icon name="shield" [size]="20" />{{ 'common.verified' | t }}</span>
        </div>
      </div>
      <p class="meta caption">
        <app-icon name="pin" [size]="20" />
        {{ 'common.distance' | t: { km: helper().distanceKm?.toLocaleString(locale()) ?? '', district: helper().district } }}
      </p>
      <p class="meta caption">
        <app-icon name="star" [size]="20" />
        {{ helper().reviewCount ? ('review.summary' | t: { rating: helper().rating?.toLocaleString(locale()) ?? '', count: helper().reviewCount }) : ('review.none' | t) }}
      </p>
      <div class="helper__actions"><ng-content /></div>
    </article>
  `,
  styles: `
    .helper {
      height: 100%;
    }
    .helper__head {
      display: flex;
      align-items: center;
      gap: 0.875rem;
    }
    .helper__name {
      gap: 0.25rem;
    }
    .helper__actions {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      margin-top: auto;
      padding-top: 0.5rem;
    }
  `,
})

export class HelperCard {
  readonly helper = input.required<HelperSummary>();
  readonly locale = input('de-AT');
  protected readonly initials = initials;
}

