import { httpResource } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Location } from '@angular/common';
import { RouterLink } from '@angular/router';
import { initials } from '../../core/format';
import { HELP_TYPE_ICON } from '../../core/help-types';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { Helper, Review, Weekday } from '../../core/mock-data';
import { Icon } from '../../shared/icon/icon';

@Component({
  selector: 'app-helper-profile',
  imports: [RouterLink, Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './helper-profile.html',
  styleUrl: './helper-profile.scss',
})
export class HelperProfile {
  private readonly location = inject(Location);
  protected readonly i18n = inject(I18n);
  protected readonly typeIcon = HELP_TYPE_ICON;
  protected readonly days: Weekday[] = ['mo', 'tu', 'we', 'th', 'fr', 'sa', 'su'];

  readonly id = input.required<string>();
  protected readonly helper = httpResource<Helper>(() => `/api/helpers/${this.id()}`);
  protected readonly initials = initials;

  protected dayParts(helper: Helper, day: Weekday): string {
    return helper.availability[day].map((part) => this.i18n.t(`daypart.${part}`)).join(', ');
  }

  protected praise(review: Review): string {
    return review.good.map((g) => this.i18n.t(`rate.${g}`)).join(', ');
  }

  protected date(iso: string): string {
    return new Intl.DateTimeFormat(this.i18n.locale(), { dateStyle: 'medium' }).format(new Date(iso));
  }

  protected back(): void {
    this.location.back();
  }
}
