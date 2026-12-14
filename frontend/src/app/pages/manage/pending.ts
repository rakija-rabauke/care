import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../../core/auth';
import { TranslatePipe } from '../../core/i18n/i18n';
import { Icon } from '../../shared/icon/icon';

@Component({
  selector: 'app-pending',
  imports: [Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container container--narrow page stack">
      <h1 class="display" tabindex="-1">{{ 'pending.title' | t }}</h1>
      <div class="notice"><app-icon name="clock" [size]="32" /><p class="text-l">{{ 'pending.text' | t }}</p></div>
      <button type="button" class="btn btn--primary start-self" (click)="check()">{{ 'pending.check' | t }}</button>
      <p role="status">{{ checked() ? ('pending.still' | t) : '' }}</p>
    </div>
  `,
})
export class Pending {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  protected readonly checked = signal(false);

  protected async check(): Promise<void> {
    this.checked.set(false);
    await this.auth.loadMe();
    if (this.auth.home() === '/pending') this.checked.set(true);
    else await this.router.navigate([this.auth.home()]);
  }
}
