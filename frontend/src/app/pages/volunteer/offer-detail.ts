import { httpResource } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, input, numberAttribute, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ActionState } from '../../core/action-state';
import { Data } from '../../core/data';
import { dateLong } from '../../core/format';
import { HELP_TYPE_ICON } from '../../core/help-types';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { HelpRequest } from '../../core/mock-data';
import { ActionMessages } from '../../shared/action-messages/action-messages';
import { ConfirmButton } from '../../shared/confirm-button/confirm-button';
import { Icon } from '../../shared/icon/icon';
import { RequestDates } from '../../shared/request-dates/request-dates';
import { StatusBadge } from '../../shared/status-badge/status-badge';
import { VisitCard } from '../../shared/visit-card/visit-card';

/**
 * Request details for volunteers and the confirmation after accepting.
 * The exact address is only shown once the volunteer has accepted.
 */
@Component({
  selector: 'app-offer-detail',
  imports: [RouterLink, ActionMessages, ConfirmButton, Icon, StatusBadge, VisitCard, RequestDates, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './offer-detail.html',
})
export class OfferDetail {
  protected readonly data = inject(Data);
  private readonly router = inject(Router);
  protected readonly i18n = inject(I18n);
  protected readonly typeIcon = HELP_TYPE_ICON;
  protected readonly action = new ActionState();

  /** Route parameter :id */
  readonly id = input.required({ transform: numberAttribute });
  /** Route data: true on /nearby/:id/accepted */
  readonly accepted = input(false);

  protected readonly resource = httpResource<HelpRequest>(() => `/api/requests/${this.id()}`);
  protected readonly request = computed(() => (this.resource.hasValue() ? this.resource.value() : undefined));
  protected readonly isMine = computed(() => {
    const r = this.request();
    return !!r && this.data.isMyVisit(r);
  });
  protected readonly dateText = computed(() => {
    const r = this.request();
    return r ? dateLong(r.date, this.i18n.locale()) : '';
  });

  /** Just cancelled on this page */
  protected readonly withdrawn = signal(false);

  protected async withdraw(): Promise<void> {
    if (!(await this.action.run(() => this.data.withdraw(this.id()), ''))) return;
    this.withdrawn.set(true);
    this.resource.reload();
    // the button is gone, so move the focus to the message
    this.action.focus('withdrawn');
  }

  protected async accept(): Promise<void> {
    if (await this.action.run(() => this.data.accept(this.id()), '')) {
      this.router.navigate(['/nearby', this.id(), 'accepted']);
    } else if (this.action.error() === 409) {
      this.router.navigate(['/nearby'], { queryParams: { taken: 1 } });
    }
  }
}
