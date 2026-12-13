import { ChangeDetectionStrategy, Component, DOCUMENT, computed, effect, inject, input, signal } from '@angular/core';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { Icon } from '../../shared/icon/icon';
import { TextField } from '../../shared/text-field/text-field';

type Topic = 'question' | 'problem' | 'data' | 'other';

@Component({
  selector: 'app-contact',
  imports: [Icon, TextField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './contact.html',
  styles: `
    select,
    textarea {
      width: 100%;
      padding: var(--space-3) var(--space-4);
      border: 2px solid var(--color-border);
      border-radius: var(--radius-s);
      background: var(--color-card);
      font: inherit;
      color: inherit;
    }
    select {
      min-height: 3.5rem;
    }
    textarea {
      min-height: 8rem;
      resize: vertical;
    }
    .field--error textarea {
      border: 3px solid var(--color-error);
    }
    .submit {
      align-self: flex-start;
    }
  `,
})
export class Contact {
  private readonly i18n = inject(I18n);
  private readonly document = inject(DOCUMENT);

  protected readonly topics: Topic[] = ['question', 'problem', 'data', 'other'];
  readonly topicParam = input<string>(undefined, { alias: 'topic' });
  protected readonly topic = signal<Topic>('question');
  protected readonly name = signal('');
  protected readonly email = signal('');
  protected readonly message = signal('');
  protected readonly submitted = signal(false);
  protected readonly sent = signal(false);

  private readonly errors = computed(() => {
    const e: Record<string, string> = {};
    if (!this.name().trim()) e['name'] = this.i18n.t('contact.errName');
    if (!/^\S+@\S+\.\S+$/.test(this.email().trim())) e['email'] = this.i18n.t('contact.errEmail');
    if (!this.message().trim()) e['message'] = this.i18n.t('contact.errMessage');
    return e;
  });

  constructor() {
    effect(() => {
      if (this.topicParam() === 'problem') this.topic.set('problem');
    });
  }

  protected error(field: string): string | null {
    return this.submitted() ? (this.errors()[field] ?? null) : null;
  }

  protected setTopic(event: Event): void {
    this.topic.set((event.target as HTMLSelectElement).value as Topic);
  }

  protected send(event: Event): void {
    event.preventDefault();
    this.submitted.set(true);
    const first = Object.keys(this.errors())[0];
    if (first) {
      setTimeout(() => this.document.getElementById(`contact-${first}`)?.focus());
      return;
    }
    this.sent.set(true);
  }
}