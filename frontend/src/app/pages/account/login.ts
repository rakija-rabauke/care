import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DOCUMENT, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../core/auth';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { TranslationKey } from '../../core/i18n/translations';
import { Icon } from '../../shared/icon/icon';
import { TextField } from '../../shared/text-field/text-field';

@Component({
  selector: 'app-login',
  imports: [RouterLink, Icon, TextField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.html',
})
export class Login {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18n);
  private readonly document = inject(DOCUMENT);

  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly showPassword = signal(false);
  protected readonly submitted = signal(false);
  protected readonly pending = signal(false);
  protected readonly serverError = signal<TranslationKey | null>(null);

  private readonly errors = computed(() => {
    const e: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(this.email().trim())) e['email'] = this.i18n.t('login.errEmail');
    if (!this.password()) e['password'] = this.i18n.t('login.errPassword');
    return e;
  });

  protected error(field: string): string | null {
    return this.submitted() ? (this.errors()[field] ?? null) : null;
  }

  protected async submit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.pending()) return;
    this.serverError.set(null);
    this.submitted.set(true);
    const first = Object.keys(this.errors())[0];
    if (first) {
      setTimeout(() => this.document.getElementById(`login-${first}`)?.focus());
      return;
    }
    this.pending.set(true);
    try {
      await this.auth.login(this.email().trim(), this.password());
      await this.router.navigate([this.auth.home()]);
    } catch (e) {
      const status = e instanceof HttpErrorResponse ? e.status : 0;
      this.serverError.set(status === 401 ? 'login.errWrong' : status === 423 ? 'login.errBlocked' : 'login.errServer');
    } finally {
      this.pending.set(false);
    }
  }
}
