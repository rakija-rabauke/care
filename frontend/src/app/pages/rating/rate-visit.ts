import { ChangeDetectionStrategy, Component, DOCUMENT, computed, inject, input, numberAttribute, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Data } from '../../core/data';
import { dateLong } from '../../core/format';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { TranslationKey } from '../../core/i18n/translations';
import { Icon } from '../../shared/icon/icon';
import { StarRating } from '../../shared/star-rating/star-rating';

@Component({
  selector: 'app-rate-visit',
  imports: [RouterLink, Icon, StarRating, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './rate-visit.html',
})
export class RateVisit {
  protected readonly data = inject(Data);
  protected readonly i18n = inject(I18n);
  private readonly document = inject(DOCUMENT);

  /** Route parameter :id */
  readonly id = input.required({ transform: numberAttribute });
  protected readonly request = computed(() => this.data.request(this.id()));
  protected readonly helper = computed(() => this.data.helper(this.request()?.helperId ?? null));
  protected readonly asVolunteer = computed(() => this.data.role() === 'volunteer');
  protected readonly dateText = computed(() => {
    const r = this.request();
    return r ? dateLong(r.date, this.i18n.locale()) : '';
  });

  protected readonly stars = signal(0);
  protected readonly tookPlace = signal<'yes' | 'no'>('yes');
  protected readonly comment = signal('');
  protected readonly showPublic = signal(true);
  protected readonly good = signal<string[]>([]);
  protected readonly goodOptions: TranslationKey[] = ['rate.punctual', 'rate.friendly', 'rate.patient', 'rate.informed', 'rate.listened'];
  protected readonly error = signal<string | null>(null);
  protected readonly sent = signal(false);

  protected toggleGood(key: string, checked: boolean): void {
    this.good.update((list) => (checked ? [...list, key] : list.filter((k) => k !== key)));
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.stars() === 0) {
      this.error.set(this.i18n.t('rate.errStars'));
      setTimeout(() => this.document.querySelector<HTMLInputElement>('input[name="stars"]')?.focus());
      return;
    }
    this.error.set(null);
    this.data.rate(this.id());
    this.sent.set(true);
    setTimeout(() => this.document.querySelector<HTMLElement>('#content h1')?.focus());
  }
}
