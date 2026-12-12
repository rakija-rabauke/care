import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <img src="logo-clover.png" alt="" width="40" height="47" class="logo__mark" />
    <span class="logo__text">
      <span class="logo__name">C.A.R.E.</span>
      @if (withTagline()) {
        <span class="logo__tagline">Community Assistance<br />&amp; Resource Exchange</span>
      }
    </span>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      color: var(--color-primary);
    }
    .logo__mark {
      width: 2.25rem;
      height: auto;
    }
    .logo__text {
      display: flex;
      flex-direction: column;
    }
    .logo__name {
      font-family: var(--font-logo);
      font-weight: 800;
      font-size: 1.5rem;
      line-height: 1.05;
      letter-spacing: 0.02em;
    }
    .logo__tagline {
      font-family: var(--font-logo);
      font-weight: 800;
      font-size: 0.875rem;
      line-height: 1.15;
      white-space: nowrap;
      color: var(--color-primary-dark);
    }
    :host(.logo--large) .logo__mark {
      width: 3rem;
    }
    :host(.logo--large) .logo__name {
      font-size: 2rem;
    }
  `,
})
export class Logo {
  readonly withTagline = input(false);
}
