import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { Trainings } from '../../core/trainings';

@Component({
  selector: 'app-training-page',
  imports: [TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="container container--narrow page stack">
      <div class="page-head">
        <h1 class="display" tabindex="-1">{{ 'training.title' | t }}</h1>
        <p class="text-l text-muted">{{ 'training.intro' | t }}</p>
      </div>
      @if (store.failed()) {
        <p class="card" role="alert">{{ 'admin.loadFailed' | t }}</p>
      } @else if (store.items(); as items) {
        @for (u of items; track u.id) {
          <article class="card stack stack--s">
            <h2>{{ i18n.lang() === 'en' ? u.titleEn : u.titleDe }}</h2>
            <p class="text">{{ i18n.lang() === 'en' ? u.textEn : u.textDe }}</p>
            @if (u.updatedBy) {
              <p class="caption text-muted">{{ 'manage.source' | t: { name: u.updatedBy } }}</p>
            }
          </article>
        } @empty {
          <p class="card text-muted">{{ 'training.none' | t }}</p>
        }
      } @else {
        <p class="text-muted">{{ 'common.loading' | t }}</p>
      }
    </div>
  `,
  styles: `
    .text {
      white-space: pre-line;
      overflow-wrap: anywhere;
    }
  `,
})
export class TrainingPage {
  protected readonly store = inject(Trainings);
  protected readonly i18n = inject(I18n);

  constructor() {
    void this.store.load();
  }
}
