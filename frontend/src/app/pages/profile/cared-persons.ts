import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActionState } from '../../core/action-state';
import { AddressCheck } from '../../core/address-lookup';
import { Data } from '../../core/data';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { Relation } from '../../core/mock-data';
import { ActionMessages } from '../../shared/action-messages/action-messages';
import { AddressStatus } from '../../shared/address-status/address-status';
import { Icon } from '../../shared/icon/icon';
import { TextField } from '../../shared/text-field/text-field';
import { FamilyPhone } from './family-phone';
import { PersonAccount } from './person-account';

@Component({
  selector: 'app-cared-persons',
  imports: [ActionMessages, AddressStatus, FamilyPhone, Icon, PersonAccount, TextField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cared-persons.html',
})
export class CaredPersons {
  protected readonly data = inject(Data);
  private readonly i18n = inject(I18n);
  protected readonly action = new ActionState();

  protected readonly addressCheck = new AddressCheck((found) => {
    if (found.district) this.district.set(found.district);
  });

  protected readonly relations: Relation[] = ['mother', 'father', 'partner', 'grandparent', 'neighbour', 'other'];
  protected readonly hasAccounts = computed(() => this.data.caresFor().some((p) => p.accountEmail));
  protected readonly formOpen = signal(false);
  protected readonly showErrors = signal(false);

  // Form values
  protected readonly name = signal('');
  protected readonly relation = signal<Relation | ''>('');
  protected readonly address = signal('');
  protected readonly district = signal('');

  private readonly errors = computed(() => {
    const e: Record<string, string> = {};
    if (!this.name().trim()) e['name'] = this.i18n.t('person.errName');
    if (!this.relation()) e['relation'] = this.i18n.t('person.errRelation');
    if (!this.address().trim()) e['address'] = this.i18n.t('person.errAddress');
    if (!this.district().trim()) e['district'] = this.i18n.t('person.errDistrict');
    return e;
  });

  protected error(field: string): string | null {
    return this.showErrors() ? (this.errors()[field] ?? null) : null;
  }

  protected open(): void {
    this.name.set('');
    this.relation.set('');
    this.address.set('');
    this.district.set('');
    this.addressCheck.reset();
    this.showErrors.set(false);
    this.action.reset();
    this.formOpen.set(true);
    this.action.focus('person-name');
  }

  protected close(): void {
    this.action.reset();
    this.hideForm();
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    await this.addressCheck.check(this.address());
    const relation = this.relation();
    const first = Object.keys(this.errors())[0];
    if (first || !relation) {
      this.showErrors.set(true);
      this.action.focus(`person-${first}`);
      return;
    }
    const name = this.name().trim();
    const person = { name, relation, address: this.address().trim(), district: this.district().trim() };
    if (await this.action.run(() => this.data.addCaredPerson(person), this.i18n.t('person.saved', { name }))) this.hideForm();
    else this.action.focus('person-address');
  }

  private hideForm(): void {
    this.formOpen.set(false);
    this.action.focus('person-add');
  }
}
