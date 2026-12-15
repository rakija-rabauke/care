import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../../core/auth';
import { Data } from '../../core/data';
import { dateLong, initials, nameList } from '../../core/format';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { TODAY, UserRef } from '../../core/mock-data';
import { Icon } from '../../shared/icon/icon';
import { LogoutButton } from '../../shared/logout-button/logout-button';
import { VisitCard } from '../../shared/visit-card/visit-card';

@Component({
  selector: 'app-start',
  imports: [RouterLink, Icon, LogoutButton, VisitCard, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './start.html',
  styleUrl: './start.scss',
})
export class Start {
  protected readonly auth = inject(Auth);
  protected readonly data = inject(Data);
  private readonly i18n = inject(I18n);

  protected readonly today = computed(() => dateLong(TODAY, this.i18n.locale()));
  protected readonly personNames = computed(() =>
    nameList(this.data.caresFor().map((p) => p.name), this.i18n.locale()),
  );
  protected readonly personsWithRelation = computed(() =>
    nameList(this.data.caresFor().map((p) => `${p.name} (${this.i18n.t(`relation.${p.relation}`)})`), this.i18n.locale()),
  );
  protected readonly nextVisits = computed(() => this.data.upcoming().slice(0, 4));

  // Person with dementia
  protected readonly todayVisit = computed(() => this.data.upcoming().find((v) => v.date === TODAY));
  protected readonly laterVisit = computed(() => this.data.upcoming().find((v) => v.date > TODAY));

  protected readonly initials = initials;

  protected firstName(helper: UserRef | null): string {
    return helper?.name.split(' ')[0] ?? '';
  }

  protected dayName(iso: string): string {
    return dateLong(iso, this.i18n.locale());
  }

  protected readonly lastMessage = computed(() => {
    const conv = this.data.conversations().find((c) => c.unread > 0) ?? this.data.conversations()[0];
    const msg = conv.messages.filter((m) => !m.fromMe).at(-1);
    return { conv, text: msg?.text ?? '' };
  });
}
