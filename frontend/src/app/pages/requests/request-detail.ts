import { httpResource } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, input, numberAttribute } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ActionState } from '../../core/action-state';
import { Data } from '../../core/data';
import { dateLong } from '../../core/format';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { Helper, HelperSummary } from '../../core/mock-data';
import { ActionMessages } from '../../shared/action-messages/action-messages';
import { ConfirmButton } from '../../shared/confirm-button/confirm-button';
import { HelperCard } from '../../shared/helper-card/helper-card';
import { Icon } from '../../shared/icon/icon';
import { RequestDates } from '../../shared/request-dates/request-dates';
import { StatusBadge } from '../../shared/status-badge/status-badge';

@Component({
  selector: 'app-request-detail',
  imports: [RouterLink, ActionMessages, Icon, StatusBadge, ConfirmButton, HelperCard, RequestDates, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './request-detail.html',
})
export class RequestDetail {
  protected readonly data = inject(Data);
  protected readonly i18n = inject(I18n);
  protected readonly action = new ActionState();

  readonly id = input.required({ transform: numberAttribute });
  readonly sent = input<string>();

  protected readonly request = computed(() => this.data.request(this.id()));

  // The addresses are signals of their own, so that polling the request does not load them again
  private readonly helperUrl = computed(() => {
    const helper = this.request()?.helper;
    return helper ? `/api/helpers/${helper.id}` : undefined;
  });
  protected readonly helper = httpResource<Helper>(() => this.helperUrl());
  private readonly suggestionsUrl = computed(() => {
    const r = this.request();
    return r && !r.helper && this.data.canCancel(r) ? `/api/requests/${r.id}/suggestions` : undefined;
  });
  protected readonly suggestions = httpResource<HelperSummary[]>(() => this.suggestionsUrl());

  protected readonly dateText = computed(() => {
    const r = this.request();
    return r ? dateLong(r.date, this.i18n.locale()) : '';
  });
  protected readonly cancelQuestion = computed(() => {
    const helper = this.request()?.helper;
    return helper ? this.i18n.t('detail.cancelConfirmHelper', { name: helper.name }) : this.i18n.t('detail.cancelConfirm');
  });

  protected async cancel(): Promise<void> {
    if (await this.action.run(() => this.data.cancel(this.id()), '')) this.action.focus('cancelled');
  }

  protected invite(helperId: number): void {
    void this.action.run(() => this.data.invite(this.id(), helperId), '');
  }
}
