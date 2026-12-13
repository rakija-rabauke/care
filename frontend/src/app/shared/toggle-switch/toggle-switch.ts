import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { TranslatePipe } from '../../core/i18n/i18n';

@Component({
  selector: 'app-toggle-switch',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" role="switch" class="switch" [attr.aria-checked]="checked()" (click)="checked.set(!checked())">
      <span class="switch__label">{{ label() }}</span>
      <span class="switch__track" aria-hidden="true"><span class="switch__knob"></span></span>
      <span class="switch__state" aria-hidden="true">{{ (checked() ? 'common.on' : 'common.off') | t }}</span>
    </button>
  `,
  styles: `
    .switch {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      width: 100%;
      min-height: 3.25rem;
      padding: 0.5rem 0;
      border: 0;
      background: none;
      font: inherit;
      color: inherit;
      text-align: left;
      cursor: pointer;
    }
    .switch__label {
      flex: 1;
    }
    .switch__track {
      position: relative;
      flex: 0 0 3.5rem;
      height: 2rem;
      border: 2px solid var(--color-border);
      border-radius: 1rem;
      background: var(--color-card);
    }
    .switch__knob {
      position: absolute;
      top: 0.1875rem;
      left: 0.1875rem;
      width: 1.375rem;
      height: 1.375rem;
      border-radius: 50%;
      background: var(--color-border);
    }
    .switch[aria-checked='true'] .switch__track {
      border-color: var(--color-primary);
      background: var(--color-primary);
    }
    .switch[aria-checked='true'] .switch__knob {
      left: auto;
      right: 0.1875rem;
      background: var(--color-card);
    }
    .switch__state {
      min-width: 2.5rem;
      font-weight: 700;
      color: var(--color-text-muted);
    }
    .switch[aria-checked='true'] .switch__state {
      color: var(--color-primary);
    }
  `,
})
export class ToggleSwitch {
  readonly label = input.required<string>();
  readonly checked = model(false);
}
