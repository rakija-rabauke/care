import { ChangeDetectionStrategy, Component, DOCUMENT, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Data } from '../../core/data';
import { dateLong, isTime, normalizeTime } from '../../core/format';
import { HELP_TYPES, HELP_TYPE_ICON } from '../../core/help-types';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { HelpType, TODAY } from '../../core/mock-data';
import { Icon } from '../../shared/icon/icon';
import { Steps } from '../../shared/steps/steps';
import { TextField } from '../../shared/text-field/text-field';

type Step = 1 | 2 | 3;

@Component({
  selector: 'app-new-request',
  imports: [RouterLink, Icon, Steps, TextField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './new-request.html',
  styleUrl: './new-request.scss',
})
export class NewRequest {
  private readonly data = inject(Data);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly i18n = inject(I18n);

  protected readonly types = HELP_TYPES;
  protected readonly typeIcon = HELP_TYPE_ICON;
  protected readonly step = signal<Step>(1);
  protected readonly showErrors = signal(false);

  // Form values
  protected readonly type = signal<HelpType | null>(null);
  protected readonly title = signal('');
  protected readonly date = signal('');
  protected readonly start = signal('');
  protected readonly end = signal('');
  protected readonly note = signal('');
  protected readonly destination = signal('');

  protected readonly persons = this.data.caresFor;
  protected readonly personId = signal<number | null>(null);
  protected readonly person = computed(() => {
    const persons = this.persons();
    return persons.length === 1 ? persons[0] : (persons.find((p) => p.id === this.personId()) ?? null);
  });

  readonly helper = input<string>();
  protected readonly invitedHelper = computed(() => this.data.helper(this.helper() ?? null));

  protected readonly stepLabel = computed(() =>
    this.i18n.t(this.step() === 1 ? 'wizard.step1' : this.step() === 2 ? 'wizard.step2' : 'wizard.step3'),
  );
  protected readonly dateText = computed(() => (this.date() ? dateLong(this.date(), this.i18n.locale()) : ''));

  private readonly errors = computed(() => {
    const e: Record<string, string> = {};
    if (this.step() === 1 && !this.type()) e['type'] = this.i18n.t('wizard.errType');
    if (this.step() === 1 && this.persons().length > 1 && !this.person()) e['person'] = this.i18n.t('wizard.errPerson');
    if (this.step() === 2) {
      if (!this.title().trim()) e['title'] = this.i18n.t('wizard.errTitle');
      if (this.type() === 'escort' && !this.destination().trim()) e['destination'] = this.i18n.t('wizard.errDestination');
      if (!this.date()) e['date'] = this.i18n.t('wizard.errDate');
      else if (this.date() < TODAY) e['date'] = this.i18n.t('wizard.errDatePast');
      if (!isTime(this.start())) e['start'] = this.i18n.t('wizard.errTime', { example: '17:00' });
      if (!isTime(this.end())) e['end'] = this.i18n.t('wizard.errTime', { example: '20:00' });
      else if (isTime(this.start()) && normalizeTime(this.end()) <= normalizeTime(this.start()))
        e['end'] = this.i18n.t('wizard.errEnd');
    }
    return e;
  });

  protected error(field: string): string | null {
    return this.showErrors() ? (this.errors()[field] ?? null) : null;
  }

  protected next(): void {
    const fields = Object.keys(this.errors());
    if (fields.length) {
      this.showErrors.set(true);
      setTimeout(() => this.document.getElementById(`field-${fields[0]}`)?.focus());
      return;
    }
    this.showErrors.set(false);
    this.goTo((this.step() + 1) as Step);
  }

  protected goTo(step: Step): void {
    this.step.set(step);
    setTimeout(() => this.document.querySelector<HTMLElement>('#content h1')?.focus());
  }

  protected submit(): void {
    const id = this.data.createRequest({
      type: this.type()!,
      title: this.title().trim(),
      date: this.date(),
      start: normalizeTime(this.start()),
      end: normalizeTime(this.end()),
      note: this.note().trim(),
      destination: this.type() === 'escort' ? this.destination().trim() : undefined,
      person: this.person()!,
    });
    const helper = this.invitedHelper();
    if (helper) this.data.invite(id, helper.id);
    this.router.navigate(['/requests', id], { queryParams: { sent: 1 } });
  }
}
