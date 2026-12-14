import { ChangeDetectionStrategy, Component, DOCUMENT, computed, inject, input, numberAttribute } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Data } from '../../core/data';
import { dateLong } from '../../core/format';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { ConfirmButton } from '../../shared/confirm-button/confirm-button';
import { HelperCard } from '../../shared/helper-card/helper-card';
import { Icon } from '../../shared/icon/icon';
import { RequestDates } from '../../shared/request-dates/request-dates';
import { StatusBadge } from '../../shared/status-badge/status-badge';

@Component({
  selector: 'app-request-detail',
  imports: [RouterLink, Icon, StatusBadge, ConfirmButton, HelperCard, RequestDates, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './request-detail.html',
})
export class RequestDetail {
  protected readonly data = inject(Data);
  protected readonly i18n = inject(I18n);

  private readonly document = inject(DOCUMENT);

  readonly id = input.required({ transform: numberAttribute });
  readonly sent = input<string>();

  protected readonly request = computed(() => this.data.request(this.id()));
  protected readonly helper = computed(() => this.data.helper(this.request()?.helperId ?? null));
  protected readonly suggestions = computed(() => {
    const r = this.request();
    return r ? this.data.helpers.filter((h) => h.types.includes(r.type)) : [];
  });
  protected readonly dateText = computed(() => {
    const r = this.request();
    return r ? dateLong(r.date, this.i18n.locale()) : '';
  });
  protected readonly cancelQuestion = computed(() => {
    const helper = this.helper();
    return helper ? this.i18n.t('detail.cancelConfirmHelper', { name: helper.name }) : this.i18n.t('detail.cancelConfirm');
  });

  protected cancel(): void {
    this.data.cancel(this.id());
    setTimeout(() => this.document.getElementById('cancelled')?.focus());
  }
}
