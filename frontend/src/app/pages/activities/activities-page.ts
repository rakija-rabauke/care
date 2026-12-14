import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Activities } from '../../core/activities';
import { TranslatePipe } from '../../core/i18n/i18n';
import { ActivityInfo } from '../../shared/activity-info/activity-info';

@Component({
  selector: 'app-activities-page',
  imports: [ActivityInfo, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container page stack">
      <div class="page-head">
        <h1 class="display" tabindex="-1">{{ 'activity.title' | t }}</h1>
        <p class="text-l text-muted">{{ 'activity.intro' | t }}</p>
      </div>
      @if (store.failed()) {
        <p class="card" role="alert">{{ 'admin.loadFailed' | t }}</p>
      } @else if (store.items(); as items) {
        <ul class="list-reset grid">
          @for (a of items; track a.id) {
            <li class="card"><app-activity-info [activity]="a" /></li>
          } @empty {
            <li class="card text-muted">{{ 'activity.none' | t }}</li>
          }
        </ul>
      } @else {
        <p class="text-muted">{{ 'common.loading' | t }}</p>
      }
    </div>
  `,
})
export class ActivitiesPage {
  protected readonly store = inject(Activities);

  constructor() {
    void this.store.load();
  }
}
