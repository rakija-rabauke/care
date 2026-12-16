import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActionState } from '../../core/action-state';
import { AddressCheck } from '../../core/address-lookup';
import { Auth } from '../../core/auth';
import { Data } from '../../core/data';
import { HELP_TYPES } from '../../core/help-types';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { DayPart, HelpType, VolunteerProfile, Weekday } from '../../core/mock-data';
import { ActionMessages } from '../../shared/action-messages/action-messages';
import { AddressStatus } from '../../shared/address-status/address-status';
import { Icon } from '../../shared/icon/icon';
import { TextField } from '../../shared/text-field/text-field';

const NO_TIMES: VolunteerProfile['availability'] = { mo: [], tu: [], we: [], th: [], fr: [], sa: [], su: [] };

/** What families see of a volunteer. Needed before an admin can approve the account. */
@Component({
  selector: 'app-volunteer-profile',
  imports: [ActionMessages, AddressStatus, Icon, TextField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './volunteer-profile.html',
})
export class VolunteerProfileForm {
  private readonly auth = inject(Auth);
  private readonly data = inject(Data);
  private readonly i18n = inject(I18n);
  protected readonly action = new ActionState();
  protected readonly addressCheck = new AddressCheck((found) => {
    if (found.district) this.district.set(found.district);
  });

  protected readonly types = HELP_TYPES;
  protected readonly days = Object.keys(NO_TIMES) as Weekday[];
  protected readonly parts: DayPart[] = ['morning', 'afternoon', 'evening'];
  /** The form is only shown with the saved values, so that nobody overwrites them by accident */
  protected readonly state = signal<'loading' | 'failed' | 'ready'>('loading');
  protected readonly isNew = computed(() => !this.auth.user()?.hasProfile);
  protected readonly showErrors = signal(false);
  /** District of the saved profile. The exact address is not saved. */
  protected readonly savedDistrict = signal('');

  // Form values
  protected readonly about = signal('');
  protected readonly address = signal('');
  protected readonly district = signal('');
  protected readonly offers = signal<HelpType[]>([]);
  protected readonly times = signal(NO_TIMES);

  private readonly errors = computed(() => {
    const e: Record<string, string> = {};
    if (this.isNew() && !this.address().trim()) e['address'] = this.i18n.t('volunteer.errAddress');
    if (!this.district().trim()) e['district'] = this.i18n.t('person.errDistrict');
    if (!this.offers().length) e['types'] = this.i18n.t('volunteer.errTypes');
    return e;
  });

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.state.set('loading');
    try {
      const saved = await this.data.volunteerProfile();
      if (saved) {
        this.about.set(saved.about);
        this.district.set(saved.district);
        this.savedDistrict.set(saved.district);
        this.offers.set(saved.types);
        this.times.set(saved.availability);
      }
      this.state.set('ready');
    } catch {
      this.state.set('failed');
    }
  }

  protected error(field: string): string | null {
    return this.showErrors() ? (this.errors()[field] ?? null) : null;
  }

  protected toggleType(type: HelpType): void {
    this.offers.update((list) => toggle(list, type));
  }

  protected toggleTime(day: Weekday, part: DayPart): void {
    this.times.update((times) => ({ ...times, [day]: toggle(times[day], part) }));
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    // A lookup that is still running may change the district
    await this.addressCheck.check(this.address());
    const first = Object.keys(this.errors())[0];
    this.showErrors.set(!!first);
    if (first) {
      this.action.focus(`volunteer-${first}`);
      return;
    }
    const profile: VolunteerProfile = {
      about: this.about().trim(),
      address: this.address().trim(),
      district: this.district().trim(),
      types: this.offers(),
      availability: this.times(),
    };
    const done = profile.address && !this.isNew()
      ? this.i18n.t('volunteer.savedAddress', { district: profile.district })
      : this.i18n.t('volunteer.saved');
    if (await this.action.run(() => this.data.saveVolunteerProfile(profile), done)) {
      this.address.set('');
      this.addressCheck.reset();
      this.savedDistrict.set(profile.district);
    } else this.action.focus('volunteer-address');
  }
}

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((i) => i !== item) : [...list, item];
}
