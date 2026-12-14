import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ActionState } from '../../core/action-state';
import { TranslatePipe } from '../../core/i18n/i18n';
import { Icon } from '../icon/icon';

@Component({
  selector: 'app-action-messages',
  imports: [Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="status">
      @if (action().status(); as text) {
        <p class="verified"><app-icon name="check" [size]="20" />{{ text }}</p>
      }
    </div>
    @if (action().error() !== null) {
      <p class="field__error" role="alert"><app-icon name="alert" [size]="22" />{{ errorText() ?? ('admin.failed' | t) }}</p>
    }
  `,
})
export class ActionMessages {
  readonly action = input.required<ActionState>();
  readonly errorText = input<string | null>(null);
}
