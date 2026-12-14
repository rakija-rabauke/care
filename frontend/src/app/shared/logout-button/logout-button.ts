import { ChangeDetectionStrategy, Component, ElementRef, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../../core/auth';
import { TranslatePipe } from '../../core/i18n/i18n';
import { Icon } from '../icon/icon';

/** Signs the user out, but asks first so that nobody does it by accident */
@Component({
  selector: 'app-logout-button',
  imports: [Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.large]': 'large()' },
  template: `
    @if (asking()) {
      <div class="card stack stack--s" role="group" aria-labelledby="logout-question" aria-describedby="logout-hint">
        <p id="logout-question" class="question" tabindex="-1"><strong>{{ 'logout.question' | t }}</strong></p>
        <p id="logout-hint">{{ 'logout.hint' | t }}</p>
        <div class="btn-row">
          <button type="button" class="btn btn--primary" [disabled]="pending()" (click)="cancel()">{{ 'logout.stay' | t }}</button>
          <button type="button" class="btn btn--secondary confirm" [disabled]="pending()" (click)="logout()">{{ 'logout.yes' | t }}</button>
        </div>
        @if (failed()) {
          <p class="field__error" role="alert"><app-icon name="alert" [size]="22" />{{ 'login.errServer' | t }}</p>
        }
      </div>
    } @else {
      <button type="button" class="btn btn--secondary ask" (click)="ask()"><app-icon name="logout" />{{ 'profile.logout' | t }}</button>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    :host(.large) {
      font-size: var(--fs-body-l);
    }
    :host(.large) .btn {
      min-height: 4.5rem;
      font-size: var(--fs-body-l);
    }
  `,
})
export class LogoutButton {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Bigger text and buttons, for the start page of the person with dementia */
  readonly large = input(false);
  protected readonly asking = signal(false);
  protected readonly pending = signal(false);
  protected readonly failed = signal(false);

  protected ask(): void {
    this.failed.set(false);
    this.asking.set(true);
    this.focus('.question');
  }

  protected cancel(): void {
    this.asking.set(false);
    this.focus('.ask');
  }

  protected async logout(): Promise<void> {
    this.failed.set(false);
    this.pending.set(true);
    try {
      await this.auth.logout();
    } catch {
      this.failed.set(true);
      return;
    } finally {
      this.pending.set(false);
    }
    await this.router.navigate(['/login']);
  }

  private focus(selector: string): void {
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus());
  }
}
