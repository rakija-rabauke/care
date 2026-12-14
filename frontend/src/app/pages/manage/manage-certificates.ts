import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActionState } from '../../core/action-state';
import { Certificate, Certificates } from '../../core/certificates';
import { toDate, toIso } from '../../core/format';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { ActionMessages } from '../../shared/action-messages/action-messages';
import { ConfirmButton } from '../../shared/confirm-button/confirm-button';
import { Icon } from '../../shared/icon/icon';
import { TextField } from '../../shared/text-field/text-field';

@Component({
  selector: 'app-manage-certificates',
  imports: [ActionMessages, ConfirmButton, Icon, TextField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './manage-certificates.html',
  styleUrl: '../admin/admin.scss',
})
export class ManageCertificates {
  protected readonly store = inject(Certificates);
  private readonly i18n = inject(I18n);
  protected readonly action = new ActionState();

  protected readonly email = signal('');
  protected readonly title = signal('');
  protected readonly completedOn = signal('');
  protected readonly submitted = signal(false);

  private readonly errors = computed(() => {
    const e: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(this.email().trim())) e['email'] = this.i18n.t('login.errEmail');
    if (!this.title().trim()) e['title'] = this.i18n.t('admin.faqRequired');
    else if (this.title().trim().length > 150) e['title'] = this.i18n.t('admin.faqTooLong', { max: 150 });
    if (!this.completedOn() || this.completedOn() > toIso(new Date())) e['completedOn'] = this.i18n.t('certificate.errDate');
    return e;
  });
  protected readonly errorText = computed(() =>
    this.action.error() === 404 ? this.i18n.t('certificate.notFound') : null,
  );

  constructor() {
    void this.store.load();
  }

  protected error(field: string): string | null {
    return this.submitted() ? (this.errors()[field] ?? null) : null;
  }

  protected date(c: Certificate): string {
    return new Intl.DateTimeFormat(this.i18n.locale(), { dateStyle: 'medium' }).format(toDate(c.completedOn));
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.submitted.set(true);
    const first = Object.keys(this.errors())[0];
    if (first) {
      this.action.focus(`certificate-${first}`);
      return;
    }
    const input = { email: this.email().trim(), title: this.title().trim(), completedOn: this.completedOn() };
    if (await this.action.run(() => this.store.save(null, input), this.i18n.t('certificate.saved'))) {
      this.submitted.set(false);
      this.email.set('');
      this.action.focus('certificate-email');
    }
  }

  protected async remove(c: Certificate): Promise<void> {
    if (await this.action.run(() => this.store.remove(c.id), this.i18n.t('manage.deleted'))) {
      this.action.focus('certificate-email');
    }
  }
}
