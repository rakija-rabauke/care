import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/i18n';
import { Icon } from '../../shared/icon/icon';

export type LegalPage = 'imprint' | 'privacy' | 'accessibility';

@Component({
  selector: 'app-legal',
  imports: [RouterLink, Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './legal.html',
  styles: `
    .prose {
      max-width: 47.5rem;
    }
    .prose h2 {
      margin-top: var(--space-6);
    }
    .prose p,
    .prose ul {
      margin-block: var(--space-3);
    }
    .prose li + li {
      margin-top: var(--space-2);
    }
  `,
})
export class Legal {
  readonly page = input.required<LegalPage>();
}
