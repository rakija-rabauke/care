import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Data } from '../../core/data';
import { dateLong, weekdayShort } from '../../core/format';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { HelpRequest } from '../../core/mock-data';
import { Icon } from '../icon/icon';
import { StatusBadge } from '../status-badge/status-badge';

@Component({
  selector: 'app-visit-card',
  imports: [RouterLink, Icon, StatusBadge, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="visit">
      <div class="visit__date" aria-hidden="true">
        <span class="visit__weekday">{{ weekday() }}</span>
        <span class="visit__day">{{ day() }}</span>
      </div>
      <div class="visit__body">
        <h3 class="visit__title">
          @if (link(); as target) {
            <a [routerLink]="target">{{ visit().title }}</a>
          } @else {
            {{ visit().title }}
          }
        </h3>
        <p class="visit__meta">
          <app-icon name="clock" [size]="18" />
          <span>
            <span class="sr-only">{{ date() }}, </span>
            {{ 'visit.time' | t: { start: visit().start, end: visit().end } }}
          </span>
        </p>
        @if (showPerson()) {
          <p class="visit__meta">
            <app-icon name="heart" [size]="18" />
            {{ 'visit.for' | t: { name: visit().forPerson } }}
          </p>
        }
        @if (visit().status !== 'cancelled') {
          <p class="visit__meta">
            <app-icon name="user" [size]="18" />
            @if (asVolunteer()) {
              {{ 'visit.with' | t: { name: visit().forPerson } }}
            } @else if (helperName(); as helper) {
              {{ 'visit.comes' | t: { name: helper } }}
            } @else {
              {{ 'visit.nobody' | t }}
            }
          </p>
        }
        <app-status-badge [status]="visit().status" />
        <ng-content />
      </div>
    </article>
  `,
  styles: `
    .visit {
      display: flex;
      gap: 0.875rem;
      height: 100%;
      padding: 1rem;
      background: var(--color-card);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-l);
    }
    .visit__date {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      flex: 0 0 4rem;
      height: 4.5rem;
      border-radius: var(--radius-m);
      background: var(--color-primary);
      color: var(--color-on-primary);
    }
    .visit__weekday {
      font-size: var(--fs-caption);
      font-weight: 700;
      text-transform: uppercase;
    }
    .visit__day {
      font-size: var(--fs-h2);
      font-weight: 700;
      line-height: 1.2;
    }
    .visit__body {
      display: flex;
      flex-direction: column;
      gap: 0.375rem;
      min-width: 0;
    }
    .visit__title {
      font-size: var(--fs-body);
      font-weight: 700;
    }
    .visit__meta {
      display: flex;
      align-items: center;
      gap: 0.375rem;
      font-size: var(--fs-caption);
      color: var(--color-text-muted);
    }
  `,
})
export class VisitCard {
  private readonly i18n = inject(I18n);
  private readonly data = inject(Data);

  readonly visit = input.required<HelpRequest>();
  readonly link = input<(string | number)[] | null>(null);

  protected readonly asVolunteer = computed(() => this.data.role() === 'volunteer');
  /** Relatives who care for several persons need to see whom the visit is for */
  protected readonly showPerson = computed(() => this.data.caresFor().length > 1);
  protected readonly helperName = computed(() => this.data.helper(this.visit().helperId)?.name ?? null);
  protected readonly day = computed(() => Number(this.visit().date.slice(8)));
  protected readonly weekday = computed(() => weekdayShort(this.visit().date, this.i18n.locale()));
  protected readonly date = computed(() => dateLong(this.visit().date, this.i18n.locale()));
}
