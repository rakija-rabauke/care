import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActionState } from '../../core/action-state';
import { Data } from '../../core/data';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { ActionMessages } from '../../shared/action-messages/action-messages';
import { Icon } from '../../shared/icon/icon';
import { TextField } from '../../shared/text-field/text-field';

/** Number the person with dementia can call from the start page */
@Component({
  selector: 'app-family-phone',
  imports: [ActionMessages, Icon, TextField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="stack stack--s" novalidate (submit)="save($event)">
      <app-text-field fieldId="family-phone" type="tel" icon="phone" autocomplete="tel" [label]="'phone.label' | t" [hint]="'phone.hint' | t" [(value)]="phone" />
      <app-action-messages [action]="action" [errorText]="action.error() === 400 ? ('phone.err' | t) : null" />
      <button type="submit" class="btn btn--secondary start-self" [disabled]="action.pending()"><app-icon name="check" />{{ 'phone.save' | t }}</button>
    </form>
  `,
})
export class FamilyPhone {
  private readonly data = inject(Data);
  private readonly i18n = inject(I18n);
  protected readonly action = new ActionState();

  protected readonly phone = signal(this.data.user().phone);

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    await this.action.run(() => this.data.savePhone(this.phone().trim()), this.i18n.t('phone.saved'));
  }
}
