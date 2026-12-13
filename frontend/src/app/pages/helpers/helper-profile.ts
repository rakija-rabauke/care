import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Location } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Data } from '../../core/data';
import { HELP_TYPE_ICON } from '../../core/help-types';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { Weekday } from '../../core/mock-data';
import { Icon } from '../../shared/icon/icon';

@Component({
  selector: 'app-helper-profile',
  imports: [RouterLink, Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './helper-profile.html',
  styleUrl: './helper-profile.scss',
})
export class HelperProfile {
  private readonly data = inject(Data);
  private readonly location = inject(Location);
  protected readonly i18n = inject(I18n);
  protected readonly typeIcon = HELP_TYPE_ICON;
  protected readonly days: Weekday[] = ['mo', 'tu', 'we', 'th', 'fr', 'sa', 'su'];

  readonly id = input.required<string>();
  protected readonly helper = computed(() => this.data.helper(this.id()));
  protected readonly canMessage = computed(() => !!this.data.conversation(this.id()));

  protected back(): void {
    this.location.back();
  }

  protected reviewDate(iso: string): string {
    return new Intl.DateTimeFormat(this.i18n.locale(), { month: 'long', year: 'numeric' }).format(new Date(iso));
  }
}
