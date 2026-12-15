import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Data } from '../../core/data';
import { dateShort } from '../../core/format';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { TODAY } from '../../core/mock-data';
import { Icon } from '../../shared/icon/icon';

@Component({
  selector: 'app-messages',
  imports: [RouterLink, Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './messages.html',
  styleUrl: './messages.scss',
})
export class Messages {
  protected readonly data = inject(Data);
  protected readonly i18n = inject(I18n);

  /** Route parameter :id of the open conversation */
  readonly id = input<string>();
  protected readonly draft = signal('');
  protected readonly error = signal<string | null>(null);
  protected readonly pending = signal(false);
  private readonly field = viewChild<ElementRef<HTMLTextAreaElement>>('field');

  protected readonly conversation = computed(() => (this.id() ? this.data.conversation(this.id()!) : undefined));
  /** Conversation that was requested from the backend, so that it is only tried once */
  private opened?: string;

  constructor() {
    effect(() => {
      const id = this.id();
      if (!id) return;
      const conversation = this.data.conversation(id);
      if (conversation?.unread) void this.data.markRead(id);
      if (!conversation && this.data.loaded() && this.opened !== id) {
        this.opened = id;
        void this.data.openConversation(id);
      }
    });
  }

  protected when(iso: string): string {
    if (!iso) return '';
    return iso === TODAY ? this.i18n.t('calendar.today') : dateShort(iso, this.i18n.locale());
  }

  protected async send(event: Event): Promise<void> {
    event.preventDefault();
    if (this.pending()) return;
    const text = this.draft().trim();
    if (!text) {
      this.error.set(this.i18n.t('messages.empty'));
      this.field()?.nativeElement.focus();
      return;
    }
    this.error.set(null);
    this.pending.set(true);
    try {
      await this.data.sendMessage(this.id()!, text);
      this.draft.set('');
    } catch {
      this.error.set(this.i18n.t('messages.failed'));
    } finally {
      this.pending.set(false);
    }
    this.field()?.nativeElement.focus();
  }
}
