import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActionState } from '../../core/action-state';
import { Activities, Activity, ActivityInput, OwnActivities } from '../../core/activities';
import { Auth } from '../../core/auth';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { ActionMessages } from '../../shared/action-messages/action-messages';
import { ActivityInfo } from '../../shared/activity-info/activity-info';
import { ConfirmButton } from '../../shared/confirm-button/confirm-button';
import { Icon } from '../../shared/icon/icon';
import { TextField } from '../../shared/text-field/text-field';

const EMPTY: ActivityInput = { title: '', description: '', location: '', contact: '', date: '', start: '', end: '' };
const MAX: Partial<Record<keyof ActivityInput, number>> = { title: 150, description: 4000, location: 255, contact: 255 };

@Component({
  selector: 'app-manage-activities',
  imports: [ActionMessages, ActivityInfo, ConfirmButton, Icon, TextField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './manage-activities.html',
  styleUrl: '../admin/admin.scss',
})
export class ManageActivities {
  private readonly i18n = inject(I18n);
  protected readonly isAdmin = inject(Auth).isAdmin();
  protected readonly store = this.isAdmin ? inject(Activities) : inject(OwnActivities);
  protected readonly action = new ActionState();

  protected readonly fields = [
    { key: 'title', type: 'text' },
    { key: 'date', type: 'date' },
    { key: 'start', type: 'time' },
    { key: 'end', type: 'time' },
    { key: 'location', type: 'text' },
    { key: 'contact', type: 'text' },
  ] as const;

  protected readonly editing = signal<number | 'new' | null>(null);
  protected readonly form = signal<ActivityInput>(EMPTY);
  protected readonly submitted = signal(false);

  private readonly errors = computed(() => {
    const form = this.form();
    const e: Partial<Record<keyof ActivityInput, string>> = {};
    for (const key of Object.keys(EMPTY) as (keyof ActivityInput)[]) {
      const max = MAX[key];
      if (!form[key].trim()) e[key] = this.i18n.t('admin.faqRequired');
      else if (max && form[key].trim().length > max) e[key] = this.i18n.t('admin.faqTooLong', { max });
    }
    if (!e.start && !e.end && form.end <= form.start) e.end = this.i18n.t('activity.errEnd');
    return e;
  });

  constructor() {
    void this.store.load();
  }

  protected error(key: keyof ActivityInput): string | null {
    return this.submitted() ? (this.errors()[key] ?? null) : null;
  }

  protected set(key: keyof ActivityInput, value: string): void {
    this.form.update((f) => ({ ...f, [key]: value }));
  }

  protected open(a: Activity | null): void {
    this.action.reset();
    this.submitted.set(false);
    this.form.set(
      a
        ? { title: a.title, description: a.description, location: a.location, contact: a.contact, date: a.date, start: a.start, end: a.end }
        : EMPTY,
    );
    this.editing.set(a?.id ?? 'new');
    this.action.focus('activity-form-title');
  }

  protected close(): void {
    const id = this.editing();
    this.editing.set(null);
    this.action.focus(id === 'new' ? 'activity-add' : `edit-${id}`);
  }

  protected cancel(): void {
    this.action.reset();
    this.close();
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    const id = this.editing();
    if (id === null) return;
    this.submitted.set(true);
    const order = ['title', 'date', 'start', 'end', 'location', 'contact', 'description'] as const;
    const first = order.find((key) => this.errors()[key]);
    if (first) {
      this.action.focus(`activity-${first}`);
      return;
    }
    const saved = await this.action.run(
      () => this.store.save(id === 'new' ? null : id, this.form()),
      this.i18n.t('manage.saved'),
    );
    if (saved) this.close();
  }

  protected async remove(a: Activity): Promise<void> {
    if (await this.action.run(() => this.store.remove(a.id), this.i18n.t('manage.deleted'))) {
      this.action.focus('activity-add');
    }
  }
}
