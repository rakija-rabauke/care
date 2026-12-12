import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslatePipe } from '../../core/i18n/i18n';

@Component({
  selector: 'app-steps',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="steps__label">{{ 'common.step' | t: { n: current(), total: total(), label: label() } }}</p>
    <div class="steps__bar" aria-hidden="true">
      @for (step of numbers(); track step) {
        <span class="steps__segment" [class.is-done]="step <= current()"></span>
      }
    </div>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }
    .steps__label {
      font-weight: 600;
      color: var(--color-primary-dark);
    }
    .steps__bar {
      display: flex;
      gap: 0.375rem;
    }
    .steps__segment {
      flex: 1;
      height: 0.5rem;
      border-radius: 0.25rem;
      border: 1px solid var(--color-border);
      background: var(--color-primary-tint);
    }
    .steps__segment.is-done {
      border-color: var(--color-primary);
      background: var(--color-primary);
    }
  `,
})
export class Steps {
  readonly current = input.required<number>();
  readonly total = input(3);
  readonly label = input.required<string>();
  protected numbers(): number[] {
    return Array.from({ length: this.total() }, (_, i) => i + 1);
  }
}
