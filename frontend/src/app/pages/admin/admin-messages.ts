import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Admin } from '../../core/admin';
import { initials, messageTime } from '../../core/format';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { TranslationKey } from '../../core/i18n/translations';
import { poll } from '../../core/polling';
import { SupportMessage } from '../../core/support';
import { Icon } from '../../shared/icon/icon';

@Component({
  selector: 'app-admin-messages',
  imports: [RouterLink, Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-messages.html',
  styleUrl: '../messages/messages.scss',
})
export class AdminMessages {
  protected readonly admin = inject(Admin);
  private readonly i18n = inject(I18n);
  protected readonly initials = initials;

  /** Route parameter of the open conversation */
  readonly userId = input<string>();
  private readonly openId = computed(() => (this.userId() ? Number(this.userId()) : null));

  protected readonly messages = signal<SupportMessage[] | null>(null);
  protected readonly loadError = signal<TranslationKey | null>(null);
  protected readonly draft = signal('');
  protected readonly error = signal<TranslationKey | null>(null);
  protected readonly pending = signal(false);
  private readonly field = viewChild<ElementRef<HTMLTextAreaElement>>('field');

  protected readonly person = computed(() => {
    const id = this.openId();
    return (
      this.admin.conversations().find((c) => c.userId === id) ?? this.admin.users()?.find((u) => u.id === id) ?? null
    );
  });

  constructor() {
    effect(() => {
      this.openId();
      untracked(() => {
        this.messages.set(null);
        this.loadError.set(null);
        this.error.set(null);
        this.draft.set('');
      });
    });
    poll(this.openId, (id) => void this.load(id));
    if (!this.admin.users()) this.admin.loadUsers().catch(() => undefined);
  }

  protected time(iso: string): string {
    return messageTime(iso, this.i18n.locale());
  }

  protected async send(event: Event): Promise<void> {
    event.preventDefault();
    const id = this.openId();
    if (this.pending() || id === null) return;
    const text = this.draft().trim();
    if (!text) {
      this.error.set('messages.empty');
      this.field()?.nativeElement.focus();
      return;
    }
    this.error.set(null);
    this.pending.set(true);
    try {
      const sent = await this.admin.send(id, text);
      if (id !== this.openId()) return;
      this.messages.update((list) => [...(list ?? []).filter((m) => m.id !== sent.id), sent]);
      this.draft.set('');
    } catch {
      if (id === this.openId()) this.error.set('messages.failed');
    } finally {
      this.pending.set(false);
    }
    this.field()?.nativeElement.focus();
  }

  private async load(id: number): Promise<void> {
    try {
      const messages = await this.admin.thread(id);
      if (id !== this.openId()) return;
      this.messages.set(messages);
      this.loadError.set(null);
      if (messages.some((m) => !m.fromTeam && !m.read)) await this.admin.markRead(id);
    } catch (e) {
      if (id !== this.openId() || this.messages()) return;
      const missing = e instanceof HttpErrorResponse && (e.status === 404 || e.status === 400);
      this.loadError.set(missing ? 'admin.notFound' : 'admin.loadFailed');
    }
  }
}
