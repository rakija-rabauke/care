import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { ActionState } from '../../core/action-state';
import { isEmail, passwordError } from '../../core/auth';
import { Data } from '../../core/data';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { CaredPerson } from '../../core/mock-data';
import { ActionMessages } from '../../shared/action-messages/action-messages';
import { Icon } from '../../shared/icon/icon';
import { TextField } from '../../shared/text-field/text-field';

type Field = 'email' | 'password';

/** Own account of a cared person, with which the person sees the next visits */
@Component({
  selector: 'app-person-account',
  imports: [ActionMessages, Icon, TextField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './person-account.html',
  host: { class: 'stack stack--s' },
})
export class PersonAccount {
  private readonly data = inject(Data);
  private readonly i18n = inject(I18n);
  protected readonly action = new ActionState();

  readonly person = input.required<CaredPerson>();

  protected readonly formOpen = signal(false);
  /** Connect an account the person already has, instead of creating one */
  protected readonly existing = signal(false);
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly showPassword = signal(false);
  private readonly showErrors = signal(false);

  private readonly errors = computed(() => {
    const e: Partial<Record<Field, string>> = {};
    if (!isEmail(this.email())) e.email = this.i18n.t('login.errEmail');
    const password = passwordError(this.password());
    if (password) e.password = this.i18n.t(password);
    return e;
  });

  protected readonly errorText = computed(() => {
    const status = this.action.error();
    if (status === 409) return this.i18n.t(this.existing() ? 'account.errConnected' : 'account.errTaken');
    return status === 400 && this.existing() ? this.i18n.t('account.errConnect') : null;
  });

  /** Several persons are on the same page */
  protected id(part: string): string {
    return `account-${this.person().id}-${part}`;
  }

  protected error(field: Field): string | null {
    return this.showErrors() ? (this.errors()[field] ?? null) : null;
  }

  protected open(): void {
    this.email.set('');
    this.password.set('');
    this.showPassword.set(false);
    this.setExisting(false);
    this.formOpen.set(true);
    this.action.focus(this.id('title'));
  }

  protected close(): void {
    this.action.reset();
    this.password.set('');
    this.formOpen.set(false);
    this.action.focus(this.id('open'));
  }

  protected setExisting(existing: boolean): void {
    this.action.reset();
    this.showErrors.set(false);
    this.existing.set(existing);
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    const first = Object.keys(this.errors())[0];
    if (first) {
      this.showErrors.set(true);
      this.action.focus(this.id(first));
      return;
    }
    const { id, name } = this.person();
    const login = { email: this.email().trim(), password: this.password() };
    const done = this.i18n.t('account.saved', { name });
    if (await this.action.run(() => this.data.setPersonAccount(id, login, this.existing()), done)) {
      this.password.set('');
      this.formOpen.set(false);
      this.action.focus(this.id('info'));
    } else {
      this.action.focus(this.id('email'));
    }
  }
}
