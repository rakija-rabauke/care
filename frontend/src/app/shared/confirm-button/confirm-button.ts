import { ChangeDetectionStrategy, Component, ElementRef, inject, input, output, signal } from '@angular/core';
import { TranslatePipe } from '../../core/i18n/i18n';
import { TranslationKey } from '../../core/i18n/translations';
import { Icon, IconName } from '../icon/icon';

@Component({
  selector: 'app-confirm-button',
  imports: [Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (asking()) {
      <div class="confirm" role="group" [attr.aria-label]="question()">
        <p class="confirm__question" tabindex="-1"><strong>{{ question() }}</strong></p>
        <div class="btn-row">
          <button type="button" class="btn btn--secondary" (click)="cancel()">{{ cancelLabel() | t }}</button>
          <button type="button" class="btn confirm__yes" [disabled]="disabled()" (click)="confirmed.emit()">{{ confirmLabel() | t }}</button>
        </div>
      </div>
    } @else {
      <button type="button" class="btn btn--secondary confirm__ask" (click)="ask()">
        <app-icon [name]="icon()" />{{ label() | t }}<span class="sr-only">: {{ name() }}</span>
      </button>
    }
  `,
  styles: `
    .confirm {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }
    .confirm__yes {
      border-color: var(--color-error);
      background: var(--color-error);
      color: #fff;
    }
  `,
})
export class ConfirmButton {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly question = input.required<string>();
  readonly name = input.required<string>();
  readonly label = input<TranslationKey>('admin.delete');
  readonly confirmLabel = input<TranslationKey>('admin.deleteYes');
  readonly cancelLabel = input<TranslationKey>('common.cancel');
  readonly icon = input<IconName>('trash');
  readonly disabled = input(false);
  readonly confirmed = output<void>();
  protected readonly asking = signal(false);

  protected ask(): void {
    this.asking.set(true);
    this.focus('.confirm__question');
  }

  protected cancel(): void {
    this.asking.set(false);
    this.focus('.confirm__ask');
  }

  private focus(selector: string): void {
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus());
  }
}
