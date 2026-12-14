import { ChangeDetectionStrategy, Component, DOCUMENT, computed, inject, signal } from '@angular/core';
import { Data } from '../../core/data';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { Relation } from '../../core/mock-data';
import { Icon } from '../../shared/icon/icon';
import { TextField } from '../../shared/text-field/text-field';

@Component({
  selector: 'app-cared-persons',
  imports: [Icon, TextField, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cared-persons.html',
})
export class CaredPersons {
  protected readonly data = inject(Data);
  private readonly i18n = inject(I18n);
  private readonly document = inject(DOCUMENT);

  protected readonly relations: Relation[] = ['mother', 'father', 'partner', 'grandparent', 'neighbour', 'other'];
  protected readonly formOpen = signal(false);
  protected readonly showErrors = signal(false);
  protected readonly savedName = signal('');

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
    this.showErrors.set(false);
    this.savedName.set('');
    this.formOpen.set(true);
    this.focus('person-name');
  }

  protected close(): void {
    this.formOpen.set(false);
    this.focus('person-add');
  }

  protected save(event: Event): void {
    event.preventDefault();
    const relation = this.relation();
    const first = Object.keys(this.errors())[0];
    if (first || !relation) {
      this.showErrors.set(true);
      this.focus(`person-${first}`);
      return;
    }
    const name = this.name().trim();
    this.data.addCaredPerson({ name, relation, address: this.address().trim(), district: this.district().trim() });
    this.savedName.set(name);
    this.close();
  }

  private focus(id: string): void {
    setTimeout(() => this.document.getElementById(id)?.focus());
  }
}
