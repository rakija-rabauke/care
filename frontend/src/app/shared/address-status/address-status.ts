import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AddressCheck } from '../../core/address-lookup';
import { TranslatePipe } from '../../core/i18n/i18n';
import { Icon } from '../icon/icon';

/** Shows below an address field what OpenStreetMap has found */
@Component({
  selector: 'app-address-status',
  imports: [Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div aria-live="polite">
      @switch (check().state()) {
        @case ('searching') {
          <p class="caption text-muted">{{ 'address.searching' | t }}</p>
        }
        @case ('found') {
          <p class="verified"><app-icon name="check" [size]="20" />{{ 'address.found' | t: { address: check().found()?.label ?? '' } }}</p>
        }
        @case ('notFound') {
          <p class="notice notice--warning"><app-icon name="alert" />{{ 'person.errNotFound' | t }}</p>
        }
      }
    </div>
  `,
})
export class AddressStatus {
  readonly check = input.required<AddressCheck>();
}
