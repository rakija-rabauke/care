import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/i18n';
import { LanguageSwitch } from '../../shared/language-switch/language-switch';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, LanguageSwitch, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="footer">
      <div class="container footer__inner">
        <div class="footer__brand">
          <span class="footer__mark"><img src="logo-clover.png" alt="" width="24" height="28" /></span>
          <p>{{ 'footer.copy' | t }}</p>
        </div>
        <div class="footer__lang">
          <span>{{ 'lang.label' | t }}:</span>
          <app-language-switch />
        </div>
        <ul class="footer__links">
          <li><a routerLink="/contact">{{ 'footer.contact' | t }}</a></li>
          <li><a routerLink="/imprint">{{ 'footer.imprint' | t }}</a></li>
          <li><a routerLink="/privacy">{{ 'footer.privacy' | t }}</a></li>
          <li><a routerLink="/accessibility">{{ 'footer.accessibility' | t }}</a></li>
        </ul>
      </div>
    </footer>
  `,
  styles: `
    .footer {
      background: var(--color-primary-dark);
      color: var(--color-on-primary);
      font-size: var(--fs-caption);
    }
    .footer__inner {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      padding-block: 1.25rem;
    }
    .footer__brand,
    .footer__lang {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      flex-wrap: wrap;
    }
    .footer__lang span {
      font-weight: 700;
    }
    .footer__mark {
      padding: 0.25rem;
      border-radius: 0.5rem;
      background: var(--color-card);
    }
    .footer__mark img {
      width: 1.5rem;
      height: auto;
    }
    .footer__links {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem 1.25rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    a {
      display: inline-block;
      padding-block: 0.25rem;
      color: var(--color-on-primary);
    }
    :focus-visible {
      outline-color: #fff;
    }
    @media (min-width: 75rem) {
      .footer__inner {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
      }
      .footer__lang {
        display: none; /* Desktop: the language switch is in the header */
      }
    }
  `,
})
export class Footer {}
