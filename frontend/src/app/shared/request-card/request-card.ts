import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { dateShort } from '../../core/format';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { HELP_TYPE_ICON } from '../../core/help-types';
import { NearbyRequest } from '../../core/mock-data';
import { Icon } from '../icon/icon';
import { RequestDates } from '../request-dates/request-dates';
import { StatusBadge } from '../status-badge/status-badge';

/** Request card for volunteers */
@Component({
  selector: 'app-request-card',
  imports: [RouterLink, Icon, StatusBadge, RequestDates, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card stack stack--s request">
      <div class="request__top">
        @if (number()) {
          <span class="request__number" aria-hidden="true">{{ number() }}</span>
        }
        <span class="tag type-{{ request().type }}"><app-icon [name]="icon()" [size]="18" />{{ 'type.' + request().type | t }}</span>
        @if (request().status === 'urgent') {
          <app-status-badge status="urgent" />
        }
      </div>
      <h3>
        <a class="request__link" [routerLink]="['/nearby', request().id]">{{ request().title }}</a>
      </h3>
      <p class="meta caption">
        <app-icon name="clock" [size]="20" />{{ when() }}
      </p>
      <p class="meta caption">
        <app-icon name="pin" [size]="20" />
        {{ 'common.distance' | t: { km: request().distanceKm.toLocaleString(i18n.locale()), district: request().district } }}
      </p>
      <app-request-dates [request]="request()" />
    </article>
  `,
  styles: `
    .request {
      position: relative;
    }
    .request:hover {
      border-color: var(--color-primary);
    }
    .request__top {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
    }
    .request__number {
      display: grid;
      place-items: center;
      width: 2rem;
      height: 2rem;
      border-radius: 50%;
      background: var(--color-primary-dark);
      color: var(--color-on-primary);
      font-weight: 700;
    }
    .request__link {
      color: var(--color-text);
      text-decoration: underline;
      text-decoration-color: transparent;
    }
    .request__link:hover {
      text-decoration-color: currentColor;
    }
    .request__link::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: var(--radius-l);
    }
    .request__link:focus-visible {
      outline: none;
      box-shadow: none;
    }
    .request__link:focus-visible::after {
      outline: 3px solid var(--color-focus);
      outline-offset: 3px;
    }
  `,
})
export class RequestCard {
  protected readonly i18n = inject(I18n);
  readonly request = input.required<NearbyRequest>();
  readonly number = input<number | null>(null);
  protected readonly icon = computed(() => HELP_TYPE_ICON[this.request().type]);
  protected readonly when = computed(
    () =>
      `${dateShort(this.request().date, this.i18n.locale())} · ${this.i18n.t('visit.time', {
        start: this.request().start,
        end: this.request().end,
      })}`,
  );
}
