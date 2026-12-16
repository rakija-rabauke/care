import { ChangeDetectionStrategy, Component, DOCUMENT, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Admin, AdminUser } from '../../core/admin';
import { Auth } from '../../core/auth';
import { initials } from '../../core/format';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { TranslationKey } from '../../core/i18n/translations';
import { CAN_CHAT } from '../../core/support';
import { ConfirmButton } from '../../shared/confirm-button/confirm-button';
import { Icon } from '../../shared/icon/icon';
import { TextField } from '../../shared/text-field/text-field';

@Component({
  selector: 'app-admin-users',
  imports: [RouterLink, ConfirmButton, Icon, TextField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-users.html',
  styleUrl: './admin.scss',
})
export class AdminUsers {
  private readonly admin = inject(Admin);
  protected readonly auth = inject(Auth);
  private readonly i18n = inject(I18n);
  private readonly document = inject(DOCUMENT);
  protected readonly initials = initials;
  protected readonly filters = [
    { value: 'all', key: 'admin.all' },
    { value: 'pending', key: 'admin.onlyPending' },
    { value: 'blocked', key: 'admin.onlyBlocked' },
  ] as const;

  readonly id = input<string>();

  protected readonly search = signal('');
  protected readonly filter = signal<'all' | 'pending' | 'blocked'>('all');
  protected readonly loadFailed = signal(false);
  protected readonly loaded = computed(() => this.admin.users() !== null);
  protected readonly confirming = signal<number | null>(null);
  protected readonly pending = signal(false);
  protected readonly status = signal('');
  protected readonly failed = signal(false);

  protected readonly users = computed(() => {
    const id = this.id();
    if (id) return (this.admin.users() ?? []).filter((u) => u.id === Number(id));
    const term = this.search().trim().toLowerCase();
    return (this.admin.users() ?? []).filter(
      (u) =>
        (this.filter() === 'all' || (this.filter() === 'blocked' ? u.blocked : !u.approved)) &&
        `${u.fullName} ${u.email}`.toLowerCase().includes(term),
    );
  });

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loadFailed.set(false);
    try {
      await this.admin.loadUsers();
    } catch {
      this.loadFailed.set(true);
    }
  }

  protected canWrite(u: AdminUser): boolean {
    return CAN_CHAT.includes(u.role);
  }

  /** Volunteers can only be approved after they have filled in their profile */
  protected noProfile(u: AdminUser): boolean {
    return u.role === 'volunteer' && u.district === null;
  }

  protected date(iso: string): string {
    return new Intl.DateTimeFormat(this.i18n.locale(), { dateStyle: 'medium' }).format(new Date(iso));
  }

  protected ask(u: AdminUser): void {
    this.confirming.set(u.id);
    this.focus(`confirm-${u.id}`);
  }

  protected cancel(u: AdminUser): void {
    this.confirming.set(null);
    this.focus(`toggle-${u.id}`);
  }

  protected approve(u: AdminUser): Promise<void> {
    return this.run(u, () => this.admin.approve(u.id), 'admin.approvedDone');
  }

  protected setBlocked(u: AdminUser, blocked: boolean): Promise<void> {
    return this.run(u, () => this.admin.setBlocked(u.id, blocked), blocked ? 'admin.blockedDone' : 'admin.unblockedDone');
  }

  protected delete(u: AdminUser): Promise<void> {
    return this.run(u, () => this.admin.delete(u.id), 'admin.deletedDone');
  }

  private async run(u: AdminUser, action: () => Promise<void>, done: TranslationKey): Promise<void> {
    if (this.pending()) return;
    this.pending.set(true);
    this.failed.set(false);
    this.status.set('');
    try {
      await action();
      this.status.set(this.i18n.t(done, { name: u.fullName }));
    } catch {
      this.failed.set(true);
    } finally {
      this.pending.set(false);
      this.cancel(u);
    }
  }

  private focus(id: string): void {
    // after deleting, the card with the buttons is gone
    setTimeout(() => (this.document.getElementById(id) ?? this.document.querySelector('h1'))?.focus());
  }
}
