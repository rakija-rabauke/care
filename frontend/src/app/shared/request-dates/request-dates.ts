import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { dateTime } from '../../core/format';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { HelpRequest } from '../../core/mock-data';

@Component({
  selector: 'app-request-dates',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'caption text-muted request-dates' },
  template: `
    <time [attr.datetime]="request().createdAt">{{ 'common.created' | t: { date: created() } }}</time>
    @if (updated(); as changed) {
      <span aria-hidden="true"> · </span>
      <time [attr.datetime]="request().updatedAt">{{ 'common.updated' | t: { date: changed } }}</time>
    }
  `,
  styles: `
    :host {
      display: block;
      overflow-wrap: anywhere;
    }
  `,
})
export class RequestDates {
  private readonly i18n = inject(I18n);
  readonly request = input.required<Pick<HelpRequest, 'createdAt' | 'updatedAt'>>();
  protected readonly created = computed(() => dateTime(this.request().createdAt, this.i18n.locale()));
  protected readonly updated = computed(() => {
    const updatedAt = this.request().updatedAt;
    return updatedAt ? dateTime(updatedAt, this.i18n.locale()) : null;
  });
}
