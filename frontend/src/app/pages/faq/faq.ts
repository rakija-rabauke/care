import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { FaqTopic, Faqs } from '../../core/faqs';
import { toDate } from '../../core/format';
import { Icon } from '../../shared/icon/icon';
import { TextField } from '../../shared/text-field/text-field';
import { FAQ_REVIEW, FAQ_TOPICS, FAQ_TOPIC_KEYS } from './faq-data';

@Component({
  selector: 'app-faq',
  imports: [RouterLink, Icon, TextField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './faq.html',
  styleUrl: './faq.scss',
})
export class Faq {
  protected readonly i18n = inject(I18n);
  protected readonly faqs = inject(Faqs);
  protected readonly search = signal('');
  protected readonly topic = signal<FaqTopic | null>(null);
  protected readonly topicKeys = FAQ_TOPIC_KEYS;
  protected readonly topicNames = computed(() => FAQ_TOPICS[this.i18n.lang()]);

  protected readonly review = FAQ_REVIEW;
  protected readonly reviewDate = computed(() =>
    new Intl.DateTimeFormat(this.i18n.locale(), { day: 'numeric', month: 'long', year: 'numeric' }).format(
      toDate(FAQ_REVIEW.date),
    ),
  );

  private readonly filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    const en = this.i18n.lang() === 'en';
    return (this.faqs.items() ?? [])
      .map((f) => ({
        id: f.id,
        topic: f.topic,
        question: en ? f.questionEn : f.questionDe,
        answer: en ? f.answerEn : f.answerDe,
        source: f.updatedBy,
      }))
      .filter(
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

  constructor() {
    void this.faqs.load();
  }
}
