import { ChangeDetectionStrategy, Component, computed, inject, input, model } from '@angular/core';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { Icon } from '../icon/icon';

@Component({
  selector: 'app-star-rating',
  imports: [Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset>
      <legend>{{ legend() }}</legend>
      <div class="stars">
        @for (n of [1, 2, 3, 4, 5]; track n) {
          <label class="star" [class.is-on]="n <= value()">
            <input
              type="radio"
              class="sr-only"
              [name]="name()"
              [value]="n"
              [checked]="n === value()"
              (change)="value.set(n)"
            />
            <app-icon name="star" [size]="30" />
            <span>{{ n }}<span class="sr-only"> {{ (n === 1 ? 'rating.star' : 'rating.stars') | t }}</span></span>
          </label>
        }
      </div>
      @if (value() > 0) {
        <p class="meta result"><app-icon name="check" [size]="20" />{{ resultText() }}</p>
      }
    </fieldset>
  `,
  styles: `
    .stars {
      display: flex;
      gap: 0.5rem;
    }
    .star {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      flex: 0 1 5rem;
      min-height: 4.5rem;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-m);
      background: var(--color-card);
      color: var(--color-text-muted);
      font-size: var(--fs-caption);
      cursor: pointer;
    }
    .star.is-on {
      color: var(--color-primary);
    }
    .star.is-on ::ng-deep svg {
      fill: currentColor;
    }
    .star:has(input:checked) {
      border: 3px solid var(--color-primary-dark);
      background: var(--color-primary-tint);
      font-weight: 700;
    }
    .star:has(input:focus-visible) {
      outline: 3px solid var(--color-focus);
      outline-offset: 3px;
    }
    .result {
      margin-top: 0.75rem;
      color: var(--color-success);
      font-weight: 700;
    }
  `,
})
export class StarRating {
  private readonly i18n = inject(I18n);
  readonly legend = input.required<string>();
  readonly name = input('stars');
  readonly value = model(0);
  protected readonly resultText = computed(() =>
    this.i18n.t('rating.result', {
      n: this.value(),
      word: this.i18n.t(`rating.word${this.value()}` as 'rating.word1'),
    }),
  );
}
