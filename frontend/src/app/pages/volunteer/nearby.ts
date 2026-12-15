import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { Data } from '../../core/data';
import { toDate } from '../../core/format';
import { HELP_TYPES } from '../../core/help-types';
import { TranslatePipe } from '../../core/i18n/i18n';
import { HelpType, TODAY } from '../../core/mock-data';
import { Icon } from '../../shared/icon/icon';
import { RequestCard } from '../../shared/request-card/request-card';
import { RequestMap } from './request-map';

type When = 'all' | 'today' | 'week';

/** Requests nearby for volunteers with filters for radius, type and time */
@Component({
  selector: 'app-nearby',
  imports: [Icon, RequestCard, RequestMap, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './nearby.html',
  styles: `
    .list-map {
      display: grid;
      gap: var(--space-8);
      align-items: start;
    }
    .list-map > * {
      min-width: 0;
    }
    /* The map is only shown on desktop – on small screens the list is enough */
    .nearby-map {
      display: none;
    }
    @media (min-width: 64rem) {
      .list-map {
        grid-template-columns: minmax(0, 35rem) 1fr;
      }
      .nearby-map {
        display: flex;
      }
    }
  `,
})
export class Nearby {
  protected readonly data = inject(Data);
  /** Query parameter: somebody else was faster */
  readonly taken = input<string>();
  protected readonly types = HELP_TYPES;
  protected readonly radius = signal(2);
  protected readonly type = signal<HelpType | null>(null);
  protected readonly when = signal<When>('all');
  protected readonly whenOptions: When[] = ['all', 'today', 'week'];

  protected readonly results = computed(() => {
    const weekEnd = toDate(TODAY);
    weekEnd.setDate(weekEnd.getDate() + 7);
    return this.data
      .openNearby()
      .filter((r) => r.distanceKm <= this.radius())
      .filter((r) => !this.type() || r.type === this.type())
      .filter((r) => this.when() === 'all' || (this.when() === 'today' ? r.date === TODAY : toDate(r.date) <= weekEnd));
  });

  protected setRadius(event: Event): void {
    this.radius.set(Number((event.target as HTMLSelectElement).value));
  }
}
