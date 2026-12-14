import { ChangeDetectionStrategy, Component, DOCUMENT, computed, inject, input, numberAttribute, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Data } from '../../core/data';
import { dateLong } from '../../core/format';
import { HELP_TYPE_ICON } from '../../core/help-types';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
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
  imports: [RouterLink, ConfirmButton, Icon, StatusBadge, VisitCard, RequestDates, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './offer-detail.html',
})
export class OfferDetail {
  protected readonly data = inject(Data);
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  protected readonly i18n = inject(I18n);
  protected readonly typeIcon = HELP_TYPE_ICON;

  /** Route parameter :id */
  readonly id = input.required({ transform: numberAttribute });
  /** Route data: true on /nearby/:id/accepted */
  readonly accepted = input(false);

  protected readonly request = computed(() => this.data.request(this.id()));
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

  protected withdraw(): void {
    this.data.withdraw(this.id());
    this.withdrawn.set(!this.isMine());
    // the button is gone, so move the focus to the message
    setTimeout(() => this.document.getElementById('withdrawn')?.focus());
  }

  protected accept(): void {
    this.data.accept(this.id());
    this.router.navigate(['/nearby', this.id(), 'accepted']);
  }
}
