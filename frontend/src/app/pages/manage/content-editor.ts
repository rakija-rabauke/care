import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { ActionState } from '../../core/action-state';
import { ContentStore, Edited } from '../../core/content-store';
import { FaqTopic, Faqs } from '../../core/faqs';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { TranslationKey } from '../../core/i18n/translations';
import { Trainings } from '../../core/trainings';
import { ActionMessages } from '../../shared/action-messages/action-messages';
import { ConfirmButton } from '../../shared/confirm-button/confirm-button';
import { Icon } from '../../shared/icon/icon';
import { FAQ_TOPICS, FAQ_TOPIC_KEYS } from '../faq/faq-data';

type Kind = 'faq' | 'training';
type Values = Record<string, string>;
type Entry = Edited & Values;

interface Field {
  key: string;
  label: TranslationKey;
  max: number;
  lang: 'de' | 'en';
}

const FIELDS: Record<Kind, Field[]> = {
  faq: [
    { key: 'questionDe', label: 'admin.faqQuestionDe', max: 255, lang: 'de' },
    { key: 'answerDe', label: 'admin.faqAnswerDe', max: 4000, lang: 'de' },
    { key: 'questionEn', label: 'admin.faqQuestionEn', max: 255, lang: 'en' },
    { key: 'answerEn', label: 'admin.faqAnswerEn', max: 4000, lang: 'en' },
  ],
  training: [
    { key: 'titleDe', label: 'manage.titleDe', max: 255, lang: 'de' },
    { key: 'textDe', label: 'manage.textDe', max: 20000, lang: 'de' },
    { key: 'titleEn', label: 'manage.titleEn', max: 255, lang: 'en' },
    { key: 'textEn', label: 'manage.textEn', max: 20000, lang: 'en' },
  ],
};

@Component({
  selector: 'app-content-editor',
  imports: [ActionMessages, ConfirmButton, Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './content-editor.html',
  styleUrl: '../admin/admin.scss',
})
export class ContentEditor implements OnInit {
  private readonly faqs = inject(Faqs);
  private readonly trainings = inject(Trainings);
  private readonly i18n = inject(I18n);
  protected readonly action = new ActionState();

  readonly kind = input.required<Kind>();
  protected readonly fields = computed(() => FIELDS[this.kind()]);
  protected readonly store = computed(
    () => (this.kind() === 'faq' ? this.faqs : this.trainings) as unknown as ContentStore<Values, Entry>,
  );

  protected readonly topicKeys = FAQ_TOPIC_KEYS;
  protected readonly topicNames = computed(() => FAQ_TOPICS[this.i18n.lang()]);

  protected readonly groups = computed(() => {
    const items = this.store().items() ?? [];
    if (this.kind() === 'training') return [{ title: '', items }];
    return FAQ_TOPIC_KEYS.map((key: FaqTopic) => ({
      title: this.topicNames()[key],
      items: items.filter((i) => i['topic'] === key),
    })).filter((g) => g.items.length);
  });

  /** Open form: id of the entry, 'new' or null */
  protected readonly editing = signal<number | 'new' | null>(null);
  protected readonly form = signal<Values>({});
  protected readonly submitted = signal(false);

  private readonly errors = computed(() => {
    const e: Values = {};
    for (const { key, max } of this.fields()) {
      const length = (this.form()[key] ?? '').trim().length;
      if (!length) e[key] = this.i18n.t('admin.faqRequired');
      else if (length > max) e[key] = this.i18n.t('admin.faqTooLong', { max });
    }
    return e;
  });

  ngOnInit(): void {
    void this.store().load();
  }

  protected text(entry: Entry, part: 'title' | 'text'): string {
    const fields = this.fields().filter((f) => f.lang === this.i18n.lang());
    return entry[fields[part === 'title' ? 0 : 1].key];
  }

  protected date(iso: string): string {
    return new Intl.DateTimeFormat(this.i18n.locale(), { dateStyle: 'medium' }).format(new Date(iso));
  }

  protected error(key: string): string | null {
    return this.submitted() ? (this.errors()[key] ?? null) : null;
  }

  protected open(entry: Entry | null): void {
    this.action.reset();
    this.submitted.set(false);
    const values: Values = Object.fromEntries(this.fields().map(({ key }) => [key, entry?.[key] ?? '']));
    if (this.kind() === 'faq') values['topic'] = entry?.['topic'] ?? FAQ_TOPIC_KEYS[0];
    this.form.set(values);
    this.editing.set(entry?.id ?? 'new');
    this.action.focus('content-form-title');
  }

  protected close(): void {
    const id = this.editing();
    this.editing.set(null);
    this.action.focus(id === 'new' ? 'content-add' : `edit-${id}`);
  }

  protected cancel(): void {
    this.action.reset();
    this.close();
  }

  protected set(key: string, event: Event): void {
    const { value } = event.target as HTMLTextAreaElement | HTMLSelectElement;
    this.form.update((f) => ({ ...f, [key]: value }));
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    const id = this.editing();
    if (id === null) return;
    this.submitted.set(true);
    const first = this.fields().find(({ key }) => this.errors()[key]);
    if (first) {
      this.action.focus(`content-${first.key}`);
      return;
    }
    const saved = await this.action.run(
      () => this.store().save(id === 'new' ? null : id, this.form()),
      this.i18n.t('manage.saved'),
    );
    if (saved) this.close();
  }

  protected async remove(entry: Entry): Promise<void> {
    if (await this.action.run(() => this.store().remove(entry.id), this.i18n.t('manage.deleted'))) {
      this.action.focus('content-add');
    }
  }
}
