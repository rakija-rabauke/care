import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DOCUMENT, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../core/auth';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { TranslationKey } from '../../core/i18n/translations';
import { Role } from '../../core/mock-data';
import { Icon, IconName } from '../../shared/icon/icon';
import { Steps } from '../../shared/steps/steps';
import { TextField } from '../../shared/text-field/text-field';

/** BCrypt limit in the backend, in bytes */
const MAX_PASSWORD_BYTES = 72;

@Component({
  selector: 'app-register',
  imports: [RouterLink, Icon, Steps, TextField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './register.html',
})
export class Register {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  protected readonly i18n = inject(I18n);
  private readonly document = inject(DOCUMENT);

  protected readonly roles: { value: Role | 'organisation'; icon: IconName }[] = [
    { value: 'relative', icon: 'users' },
    { value: 'volunteer', icon: 'heart' },
    { value: 'self', icon: 'user' },
    { value: 'organisation', icon: 'building' },
  ];
  protected readonly step = signal<1 | 2 | 3>(1);
  protected readonly role = signal<Role | 'organisation' | null>(null);
  protected readonly name = signal('');
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly showPassword = signal(false);
  protected readonly submitted = signal(false);
  protected readonly pending = signal(false);
  protected readonly serverError = signal<TranslationKey | null>(null);
  /** Address the backend rejected because it already has an account */
  private readonly takenEmail = signal<string | null>(null);

  protected readonly stepLabel = computed(() =>
    this.i18n.t(this.step() === 1 ? 'register.step1' : this.step() === 2 ? 'register.step2' : 'register.step3'),
  );

  private readonly errors = computed(() => {
    const e: Record<string, string> = {};
    if (this.step() === 1 && !this.role()) e['role'] = this.i18n.t('register.errRole');
    if (this.step() === 2) {
      if (!this.name().trim()) e['name'] = this.i18n.t(this.role() === 'organisation' ? 'register.errOrgName' : 'register.errName');
      if (!/^\S+@\S+\.\S+$/.test(this.email().trim())) e['email'] = this.i18n.t('login.errEmail');
      else if (this.email().trim() === this.takenEmail()) e['email'] = this.i18n.t('register.errTaken');
      if (this.password().length < 8) e['password'] = this.i18n.t('register.errPassword');
      else if (new TextEncoder().encode(this.password()).length > MAX_PASSWORD_BYTES) e['password'] = this.i18n.t('register.errPasswordLong');
    }
    return e;
  });

  protected error(field: string): string | null {
    return this.submitted() ? (this.errors()[field] ?? null) : null;
  }

  protected next(): void {
    if (this.showErrors()) return;
    this.submitted.set(false);
    this.go((this.step() + 1) as 1 | 2 | 3);
  }

  /** Creates the account and logs in, then shows the last step */
  protected async create(): Promise<void> {
    const role = this.role();
    if (this.pending() || !role) return;
    this.serverError.set(null);
    if (this.showErrors()) return;

    const email = this.email().trim();
    this.pending.set(true);
    try {
      await this.auth.register({ email, password: this.password(), role, fullName: this.name().trim() });
    } catch (e) {
      if (e instanceof HttpErrorResponse && e.status === 409) {
        this.takenEmail.set(email);
        this.showErrors();
      } else {
        this.serverError.set('login.errServer');
      }
      this.pending.set(false);
      return;
    }
    try {
      await this.auth.login(email, this.password());
      this.next();
    } catch {
      // The account exists, only the automatic login failed
      await this.router.navigate(['/login']);
    } finally {
      this.pending.set(false);
    }
  }

  /** Shows the errors of the current step and focuses the first one. Returns false if there are none. */
  private showErrors(): boolean {
    const first = Object.keys(this.errors())[0];
    if (!first) return false;
    this.submitted.set(true);
    setTimeout(() => this.document.getElementById(`reg-${first}`)?.focus());
    return true;
  }

  protected go(step: 1 | 2 | 3): void {
    this.step.set(step);
    setTimeout(() => this.document.querySelector<HTMLElement>('#content h1')?.focus());
  }

  protected finish(): void {
    // volunteers have to fill in their profile before the approval
    this.router.navigate([this.role() === 'volunteer' ? '/profile' : this.auth.home()]);
  }
}
