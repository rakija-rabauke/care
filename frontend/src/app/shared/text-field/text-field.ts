import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { Icon, IconName } from '../icon/icon';

@Component({
  selector: 'app-text-field',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="field" [class.field--error]="error()">
      <label class="field__label" [for]="fieldId()">{{ label() }}</label>
      @if (hint()) {
        <p class="field__hint" [id]="fieldId() + '-hint'">{{ hint() }}</p>
      }
      <div class="field__control">
        @if (icon(); as iconName) {
          <app-icon [name]="iconName" [size]="22" />
        }
        <input
          [id]="fieldId()"
          [type]="type()"
          [value]="value()"
          [attr.autocomplete]="autocomplete()"
          [attr.min]="min()"
          [attr.inputmode]="inputmode()"
          [attr.aria-describedby]="describedBy()"
          [attr.aria-invalid]="error() ? true : null"
          [required]="required()"
          (input)="value.set($any($event.target).value)"
          (blur)="blurred.emit()"
        />
      </div>
      @if (error()) {
        <p class="field__error" [id]="fieldId() + '-error'">
          <app-icon name="alert" [size]="22" />{{ error() }}
        </p>
      }
    </div>
  `,
})
export class TextField {
  readonly fieldId = input.required<string>();
  readonly label = input.required<string>();
  readonly hint = input<string>();
  readonly error = input<string | null>(null);
  readonly type = input<'text' | 'email' | 'password' | 'search' | 'tel' | 'date' | 'time'>('text');
  readonly autocomplete = input<string | null>(null);
  readonly required = input(false);
  readonly icon = input<IconName | null>(null);
  /** Earliest allowed value, e.g. for a date */
  readonly min = input<string | null>(null);
  readonly inputmode = input<string | null>(null);
  readonly value = model('');
  /** Emitted when the field loses focus */
  readonly blurred = output<void>();

  protected readonly describedBy = computed(() => {
    const ids = [];
    if (this.hint()) ids.push(`${this.fieldId()}-hint`);
    if (this.error()) ids.push(`${this.fieldId()}-error`);
    return ids.length ? ids.join(' ') : null;
  });
}
