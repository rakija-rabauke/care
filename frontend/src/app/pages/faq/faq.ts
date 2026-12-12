import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { toDate } from '../../core/format';
import { Icon } from '../../shared/icon/icon';
import { TextField } from '../../shared/text-field/text-field';
import { FAQ_ITEMS, FAQ_REVIEW, FAQ_TOPICS, FaqTopic } from './faq-data';

@Component({
  selector: 'app-faq',
  imports: [RouterLink, Icon, TextField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './faq.html',
  styleUrl: './faq.scss',
})
export class Faq {
  protected readonly i18n = inject(I18n);
  protected readonly search = signal('');
  protected readonly topic = signal<FaqTopic | null>(null);
  protected readonly topicKeys: FaqTopic[] = ['relatives', 'safety', 'volunteers'];
  protected readonly topicNames = computed(() => FAQ_TOPICS[this.i18n.lang()]);

  protected readonly review = FAQ_REVIEW;
  protected readonly reviewDate = computed(() =>
    new Intl.DateTimeFormat(this.i18n.locale(), { day: 'numeric', month: 'long', year: 'numeric' }).format(
      toDate(FAQ_REVIEW.date),
    ),
  );

  private readonly filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    return FAQ_ITEMS[this.i18n.lang()].filter(
      (item) =>
        (!this.topic() || item.topic === this.topic()) &&
        (!term || `${item.question} ${item.answer}`.toLowerCase().includes(term)),
    );
  });

  protected readonly count = computed(() => this.filtered().length);

  protected readonly groups = computed(() =>
    this.topicKeys
      .map((key) => ({
        key,
        title: this.topicNames()[key],
        items: this.filtered().filter((item) => item.topic === key),
      }))
      .filter((group) => group.items.length > 0),
  );
}
