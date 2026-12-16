import { afterNextRender, ChangeDetectionStrategy, Component, computed, ElementRef, inject, Injector, signal, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Data } from '../../core/data';
import { dateLong, monthYear, nameList, toDate, toIso } from '../../core/format';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { HelpRequest, TODAY } from '../../core/mock-data';
import { Icon } from '../../shared/icon/icon';
import { VisitCard } from '../../shared/visit-card/visit-card';

type View = 'list' | 'month';

interface Day {
  iso: string;
  day: number;
  inMonth: boolean;
  visits: HelpRequest[];
}

@Component({
  selector: 'app-calendar',
  imports: [NgTemplateOutlet, RouterLink, Icon, VisitCard, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './calendar.html',
  styleUrl: './calendar.scss',
})
export class Calendar {
  protected readonly data = inject(Data);
  private readonly i18n = inject(I18n);
  private readonly injector = inject(Injector);
  private readonly details = viewChild<ElementRef<HTMLElement>>('details');
  protected readonly today = TODAY;

  /** Filter by cared person, null = all */
  protected readonly personId = signal<number | null>(null);
  protected readonly person = computed(() => this.data.caresFor().find((p) => p.id === this.personId()));
  protected readonly personNames = computed(
    () => this.person()?.name ?? nameList(this.data.caresFor().map((p) => p.name), this.i18n.locale()),
  );
  protected readonly simple = computed(() => this.data.role() === 'self');
  protected readonly view = signal<View>(
    this.data.role() !== 'self' && typeof window !== 'undefined' && window.innerWidth >= 1024 ? 'month' : 'list',
  );
  protected readonly month = signal(new Date(toDate(TODAY).getFullYear(), toDate(TODAY).getMonth(), 1));

  /** Day chosen in the month view, null = none */
  protected readonly selectedDay = signal<string | null>(null);

  protected readonly title = computed(() => monthYear(this.month(), this.i18n.locale()));
  protected readonly prevName = computed(() => this.monthName(-1));
  protected readonly nextName = computed(() => this.monthName(1));

  private readonly visits = computed(() => {
    const person = this.person();
    return this.data.visitsOfUser().filter((v) => !person || v.forPerson === person.name);
  });

  private readonly visitsInMonth = computed(() => {
    const m = this.month();
    const prefix = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
    return this.visits().filter((v) => v.date.startsWith(prefix));
  });

  /** One group per day that has visits – or only the day selected in the month view, even without visits. */
  protected readonly days = computed(() => {
    const selected = this.view() === 'month' ? this.selectedDay() : null;
    if (selected) {
      return [{ iso: selected, label: this.dayLabel(selected), visits: this.visits().filter((v) => v.date === selected) }];
    }
    const groups = new Map<string, HelpRequest[]>();
    for (const v of this.simple() ? this.data.upcoming() : this.visitsInMonth()) groups.set(v.date, [...(groups.get(v.date) ?? []), v]);
    return [...groups.entries()].map(([iso, visits]) => ({ iso, label: dateLong(iso, this.i18n.locale()), visits }));
  });

  /** Month view: weeks Monday–Sunday. */
  protected readonly weeks = computed(() => {
    const m = this.month();
    const first = new Date(m.getFullYear(), m.getMonth(), 1, 12);
    const start = new Date(first);
    start.setDate(1 - ((first.getDay() + 6) % 7));
    const weeks: Day[][] = [];
    const cursor = new Date(start);
    do {
      const week: Day[] = [];
      for (let i = 0; i < 7; i++) {
        const iso = toIso(cursor);
        week.push({
          iso,
          day: cursor.getDate(),
          inMonth: cursor.getMonth() === m.getMonth(),
          visits: this.visits().filter((v) => v.date === iso),
        });
        cursor.setDate(cursor.getDate() + 1);
      }
      weeks.push(week);
    } while (cursor.getMonth() === m.getMonth());
    return weeks;
  });

  protected readonly weekdays = computed(() => {
    const monday = toDate('2026-12-14');
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return new Intl.DateTimeFormat(this.i18n.locale(), { weekday: 'long' }).format(d);
    });
  });

  protected changeMonth(delta: number): void {
    const m = this.month();
    this.month.set(new Date(m.getFullYear(), m.getMonth() + delta, 1));
    this.selectedDay.set(null);
  }

  /** Shows the visits of a day below the table; a second click closes them again. */
  protected selectDay(iso: string): void {
    this.selectedDay.update((day) => (day === iso ? null : iso));
    if (!this.selectedDay()) return;
    afterNextRender(() => this.details()?.nativeElement.scrollIntoView?.({ block: 'nearest' }), { injector: this.injector });
  }

  /** Detail page of a visit – the person with dementia has none. */
  protected link(v: HelpRequest): (string | number)[] | null {
    if (this.simple()) return null;
    return this.data.role() === 'volunteer' ? ['/nearby', v.id] : ['/requests', v.id];
  }


  protected dayLabel(iso: string): string {
    return dateLong(iso, this.i18n.locale());
  }

  private monthName(delta: number): string {
    const m = this.month();
    return new Intl.DateTimeFormat(this.i18n.locale(), { month: 'long' }).format(
      new Date(m.getFullYear(), m.getMonth() + delta, 1),
    );
  }
}
