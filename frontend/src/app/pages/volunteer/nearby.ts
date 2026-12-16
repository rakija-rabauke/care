import { httpResource } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DOCUMENT, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Data, DEFAULT_RADIUS_KM, NEARBY_KM } from '../../core/data';
import { dayPartOf, toDate, weekdayOf } from '../../core/format';
import { HELP_TYPES } from '../../core/help-types';
import { TranslatePipe } from '../../core/i18n/i18n';
import { DayPart, HelpType, TODAY, VolunteerProfile } from '../../core/mock-data';
import { Icon } from '../../shared/icon/icon';
import { RequestCard } from '../../shared/request-card/request-card';
import { ToggleSwitch } from '../../shared/toggle-switch/toggle-switch';
import { RequestMap } from './request-map';

type When = 'all' | 'today' | 'week';
type Time = 'all' | DayPart;
/** Kilometres as text like the values of the select, or everything that is further away */
type Radius = '1' | '2' | '5' | 'over';
const DEFAULT_RADIUS = String(DEFAULT_RADIUS_KM) as Radius;

/** Requests nearby for volunteers with filters for radius, type, time and the own availability */
@Component({
  selector: 'app-nearby',
  imports: [RouterLink, Icon, RequestCard, RequestMap, ToggleSwitch, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './nearby.html',
  styles: `
    .filter-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2) var(--space-4);
      min-height: 2.75rem;
    }
    .filter-switch {
      max-width: 32rem;
    }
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
  private readonly document = inject(DOCUMENT);
  /** Query parameter: somebody else was faster */
  readonly taken = input<string>();
  protected readonly types = HELP_TYPES;
  protected readonly nearbyKm = NEARBY_KM;
  protected readonly radius = signal<Radius>(DEFAULT_RADIUS);
  protected readonly radiusOptions: Radius[] = ['1', '2', '5', 'over'];
  protected readonly type = signal<HelpType | null>(null);
  protected readonly when = signal<When>('all');
  protected readonly whenOptions: When[] = ['all', 'today', 'week'];
  protected readonly time = signal<Time>('all');
  protected readonly timeOptions: Time[] = ['all', 'morning', 'afternoon', 'evening'];
  protected readonly onlyAvailable = signal(false);

  protected readonly profile = httpResource<VolunteerProfile | null>(() => '/api/me/volunteer-profile');
  private readonly availability = computed(() => (this.profile.hasValue() ? this.profile.value()?.availability : undefined));
  protected readonly hasAvailability = computed(() => Object.values(this.availability() ?? {}).some((parts) => parts.length));

  protected readonly changed = computed(
    () =>
      this.radius() !== DEFAULT_RADIUS || this.type() !== null || this.when() !== 'all' || this.time() !== 'all' || this.onlyAvailable(),
  );

  protected readonly results = computed(() => {
    const weekEnd = toDate(TODAY);
    weekEnd.setDate(weekEnd.getDate() + 7);
    return this.data
      .openNearby()
      .filter((r) => (this.radius() === 'over' ? r.distanceKm > NEARBY_KM : r.distanceKm <= Number(this.radius())))
      .filter((r) => !this.type() || r.type === this.type())
      .filter((r) => this.when() === 'all' || (this.when() === 'today' ? r.date === TODAY : toDate(r.date) <= weekEnd))
      .filter((r) => this.time() === 'all' || dayPartOf(r.start) === this.time())
      .filter((r) => !this.onlyAvailable() || !!this.availability()?.[weekdayOf(r.date)].includes(dayPartOf(r.start)));
  });

  protected reset(): void {
    this.radius.set(DEFAULT_RADIUS);
    this.type.set(null);
    this.when.set('all');
    this.time.set('all');
    this.onlyAvailable.set(false);
    this.document.getElementById('filter-title')?.focus();
  }
}
