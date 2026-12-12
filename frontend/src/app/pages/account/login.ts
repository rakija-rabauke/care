import { ChangeDetectionStrategy, Component, DOCUMENT, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Data } from '../../core/data';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { Icon } from '../../shared/icon/icon';
import { TextField } from '../../shared/text-field/text-field';

@Component({
  selector: 'app-login',
  imports: [RouterLink, Icon, TextField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.html',
})
export class Login {
  private readonly data = inject(Data);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18n);
  private readonly document = inject(DOCUMENT);

  protected readonly email = signal('james.s@beispiel.at');
  protected readonly password = signal('');
  protected readonly showPassword = signal(false);
  protected readonly submitted = signal(false);

  private readonly errors = computed(() => {
    const e: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(this.email().trim())) e['email'] = this.i18n.t('login.errEmail');
    if (!this.password()) e['password'] = this.i18n.t('login.errPassword');
    return e;
  });

  protected error(field: string): string | null {
    return this.submitted() ? (this.errors()[field] ?? null) : null;
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.submitted.set(true);
    const first = Object.keys(this.errors())[0];
    if (first) {
      setTimeout(() => this.document.getElementById(`login-${first}`)?.focus());
      return;
    }
    this.data.login();
    this.router.navigate(['/']);
  }
}
