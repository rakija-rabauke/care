import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Data } from '../../core/data';
import { toDate } from '../../core/format';
import { HELP_TYPES } from '../../core/help-types';
import { TranslatePipe } from '../../core/i18n/i18n';
import { HelpType, TODAY } from '../../core/mock-data';
import { Icon } from '../../shared/icon/icon';
import { RequestCard } from '../../shared/request-card/request-card';

type When = 'all' | 'today' | 'week';

/** Requests nearby for volunteers with filters for radius, type and time */
@Component({
  selector: 'app-nearby',
  imports: [Icon, RequestCard, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './nearby.html',
})
export class Nearby {
  protected readonly data = inject(Data);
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
