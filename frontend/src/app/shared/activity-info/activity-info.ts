import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Activity } from '../../core/activities';
import { dateLong } from '../../core/format';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { Icon } from '../icon/icon';

@Component({
  selector: 'app-activity-info',
  imports: [Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 class="title">{{ activity().title }}</h2>
    <p class="meta"><app-icon name="calendar" [size]="20" />{{ date() }}, {{ 'visit.time' | t: { start: activity().start, end: activity().end } }}</p>
    <p class="meta"><app-icon name="pin" [size]="20" />{{ activity().location }}</p>
    <p class="meta"><app-icon name="building" [size]="20" />{{ activity().organisation }}</p>
    <p class="text">{{ activity().description }}</p>
    <p class="meta"><app-icon name="phone" [size]="20" />{{ 'activity.signUp' | t: { contact: activity().contact } }}</p>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }
    .title {
      font-size: var(--fs-h3);
    }
    .text,
    .meta {
      overflow-wrap: anywhere;
    }
    .text {
      white-space: pre-line;
    }
  `,
})
export class ActivityInfo {
  private readonly i18n = inject(I18n);
  readonly activity = input.required<Activity>();
  protected readonly date = computed(() => dateLong(this.activity().date, this.i18n.locale()));
}
