import { ChangeDetectionStrategy, Component, DOCUMENT, computed, inject, input, numberAttribute, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ActionState } from '../../core/action-state';
import { Data } from '../../core/data';
import { dateLong } from '../../core/format';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { Food, Mood, Praise } from '../../core/mock-data';
import { ActionMessages } from '../../shared/action-messages/action-messages';
import { Icon } from '../../shared/icon/icon';
import { StarRating } from '../../shared/star-rating/star-rating';

@Component({
  selector: 'app-rate-visit',
  imports: [RouterLink, ActionMessages, Icon, StarRating, TranslatePipe],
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
  protected readonly helper = computed(() => this.request()?.helper ?? null);
  protected readonly asVolunteer = computed(() => this.data.role() === 'volunteer');
  protected readonly dateText = computed(() => {
    const r = this.request();
    return r ? dateLong(r.date, this.i18n.locale()) : '';
  });

  protected readonly stars = signal(0);
  protected readonly tookPlace = signal<'yes' | 'no'>('yes');
  protected readonly comment = signal('');
  protected readonly showPublic = signal(true);
  protected readonly good = signal<Praise[]>([]);
  protected readonly goodOptions: Praise[] = ['punctual', 'friendly', 'patient', 'informed', 'listened'];
  // null = the volunteer cannot say it
  protected readonly mood = signal<Mood | null>(null);
  protected readonly moods: (Mood | null)[] = ['good', 'mixed', 'bad', null];
  protected readonly food = signal<Food | null>(null);
  protected readonly foods: (Food | null)[] = ['enough', 'little', 'nothing', null];
  protected readonly error = signal<string | null>(null);
  protected readonly action = new ActionState();
  protected readonly sent = signal(false);

  protected toggleGood(key: Praise, checked: boolean): void {
    this.good.update((list) => (checked ? [...list, key] : list.filter((k) => k !== key)));
  }

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.stars() === 0) {
      this.error.set(this.i18n.t('rate.errStars'));
      setTimeout(() => this.document.querySelector<HTMLInputElement>('input[name="stars"]')?.focus());
      return;
    }
    this.error.set(null);
    const stars = this.stars();
    const comment = this.comment().trim();
    const tookPlace = this.tookPlace() === 'yes';
    const save = () =>
      this.asVolunteer()
        ? this.data.report(this.id(), { tookPlace, stars, mood: tookPlace ? this.mood() : null, food: tookPlace ? this.food() : null, comment })
        : this.data.rate(this.id(), { stars, good: this.good(), comment, isPublic: this.showPublic() });
    if (!(await this.action.run(save, ''))) return;
    this.sent.set(true);
    setTimeout(() => this.document.querySelector<HTMLElement>('#content h1')?.focus());
  }
}
