import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Data } from '../../core/data';
import { TranslatePipe } from '../../core/i18n/i18n';
import { TranslationKey } from '../../core/i18n/translations';
import { HelpRequest, TODAY } from '../../core/mock-data';
import { Icon } from '../../shared/icon/icon';
import { RequestDates } from '../../shared/request-dates/request-dates';
import { VisitCard } from '../../shared/visit-card/visit-card';

@Component({
  selector: 'app-my-requests',
  imports: [RouterLink, Icon, VisitCard, RequestDates, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container page stack">
      <div class="page-head">
        <h1 class="display" tabindex="-1">{{ 'requests.title' | t }}</h1>
        <p class="text-l text-muted">{{ 'requests.intro' | t }}</p>
      </div>
      <a routerLink="/requests/new" class="btn btn--primary new"><app-icon name="plus" />{{ 'start.request' | t }}</a>

      @for (group of groups(); track group.key) {
        <section class="stack stack--s" [attr.aria-labelledby]="'group-' + group.key">
          <h2 [id]="'group-' + group.key">{{ group.key | t }} ({{ group.items.length }})</h2>
          @if (group.items.length) {
            <ul class="list-reset grid grid--3">
              @for (r of group.items; track r.id) {
                <li>
                  <app-visit-card [visit]="r" [link]="['/requests', r.id]">
                    <app-request-dates [request]="r" />
                    @if (r.status === 'done' && data.canRate(r)) {
                      <a class="link" [routerLink]="['/rate', r.id]"><app-icon name="star" [size]="20" />{{ 'requests.rate' | t }}</a>
                    }
                  </app-visit-card>
                </li>
              }
            </ul>
          } @else {
            <p class="card text-muted">{{ (data.loaded() ? 'requests.empty' : 'common.loading') | t }}</p>
          }
        </section>
      }
    </div>
  `,
  styles: `
    .new {
      align-self: flex-start;
    }
  `,
})
export class MyRequests {
  protected readonly data = inject(Data);

  protected readonly groups = computed(() => {
    const mine = this.data.visitsOfUser();
    const groups: { key: TranslationKey; items: HelpRequest[] }[] = [
      { key: 'requests.waiting', items: mine.filter((r) => r.helper === null && r.date >= TODAY) },
      { key: 'requests.confirmed', items: mine.filter((r) => r.helper !== null && r.status !== 'done' && r.date >= TODAY) },
      { key: 'requests.past', items: mine.filter((r) => r.status === 'done' || r.date < TODAY) },
    ];
    const cancelled = this.data.cancelledRequests();
    if (cancelled.length) groups.push({ key: 'requests.cancelled', items: cancelled });
    return groups;
  });
}