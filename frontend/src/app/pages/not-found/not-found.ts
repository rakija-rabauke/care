import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/i18n';
import { Icon } from '../../shared/icon/icon';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container container--narrow page stack">
      <h1 tabindex="-1">{{ 'page.notFound' | t }}</h1>
      <p class="text-l">{{ 'notFound.text' | t }}</p>
      <div class="btn-row">
        <a routerLink="/" class="btn btn--primary"><app-icon name="home" />{{ 'common.toStart' | t }}</a>
        <a routerLink="/help" class="btn btn--secondary"><app-icon name="help" />{{ 'nav.help' | t }}</a>
      </div>
    </div>
  `,
})
export class NotFound {}
