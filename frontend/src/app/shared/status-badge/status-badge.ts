import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslatePipe } from '../../core/i18n/i18n';
import { TranslationKey } from '../../core/i18n/translations';
import { VisitStatus } from '../../core/mock-data';
import { Icon, IconName } from '../icon/icon';

const VARIANTS: Record<VisitStatus, { icon: IconName; key: TranslationKey }> = {
  confirmed: { icon: 'check', key: 'status.confirmed' },
  open: { icon: 'clock', key: 'status.open' },
  urgent: { icon: 'alert', key: 'status.urgent' },
  done: { icon: 'check', key: 'status.done' },
  cancelled: { icon: 'close', key: 'status.cancelled' },
};

@Component({
  selector: 'app-status-badge',
  imports: [Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"badge badge--" + status()' },
  template: `<app-icon [name]="variant().icon" [size]="18" />{{ variant().key | t }}`,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 0.375rem;
      width: fit-content;
      padding: 0.25rem 0.75rem 0.25rem 0.625rem;
      border: 1.5px solid currentColor;
      border-radius: var(--radius-pill);
      font-size: var(--fs-caption);
      font-weight: 700;
    }
    :host(.badge--confirmed) {
      color: var(--color-success);
      background: var(--color-success-tint);
    }
    :host(.badge--open) {
      color: var(--color-warning);
      background: var(--color-warning-tint);
    }
    :host(.badge--done),
    :host(.badge--cancelled) {
      color: var(--color-text-muted);
      background: var(--color-page);
    }
    :host(.badge--urgent) {
      color: var(--color-error);
      background: var(--color-error-tint);
    }
  `,
})
export class StatusBadge {
  readonly status = input.required<VisitStatus>();
  protected readonly variant = computed(() => VARIANTS[this.status()]);
}
