import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18n, Lang, TranslatePipe } from '../../core/i18n/i18n';
import { Icon } from '../icon/icon';

@Component({
  selector: 'app-language-switch',
  imports: [Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="switch" role="group" [attr.aria-label]="'lang.label' | t">
      <app-icon name="globe" [size]="22" />
      @for (option of options; track option.code) {
        <button
          type="button"
          class="switch__option"
          [attr.lang]="option.code"
          [attr.aria-pressed]="i18n.lang() === option.code"
          (click)="i18n.lang.set(option.code)"
        >
          {{ option.short }}<span class="sr-only"> – {{ option.name }}</span>
        </button>
      }
    </div>
  `,
  styles: `
    .switch {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      padding: 0.25rem 0.25rem 0.25rem 0.625rem;
      background: var(--color-card);
      border: 2px solid var(--color-primary);
      border-radius: var(--radius-pill);
      color: var(--color-primary);
    }
    .switch__option {
      min-width: 3rem;
      min-height: 2.5rem;
      border: 0;
      border-radius: var(--radius-pill);
      background: transparent;
      color: var(--color-primary);
      font: inherit;
      font-weight: 600;
      text-decoration: underline;
      cursor: pointer;
    }
    .switch__option[aria-pressed='true'] {
      background: var(--color-primary);
      color: var(--color-on-primary);
      font-weight: 700;
      text-decoration: none;
    }
  `,
})
export class LanguageSwitch {
  protected readonly i18n = inject(I18n);
  protected readonly options: { code: Lang; short: string; name: string }[] = [
    { code: 'de', short: 'DE', name: 'Deutsch' },
    { code: 'en', short: 'EN', name: 'English' },
  ];
}
