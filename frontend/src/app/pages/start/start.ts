import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Data } from '../../core/data';
import { dateLong } from '../../core/format';
import { I18n, TranslatePipe } from '../../core/i18n/i18n';
import { TODAY } from '../../core/mock-data';
import { Icon } from '../../shared/icon/icon';
import { VisitCard } from '../../shared/visit-card/visit-card';

@Component({
  selector: 'app-start',
  imports: [RouterLink, Icon, VisitCard, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './start.html',
  styleUrl: './start.scss',
})
export class Start {
  protected readonly data = inject(Data);
  private readonly i18n = inject(I18n);

  protected readonly today = computed(() => dateLong(TODAY, this.i18n.locale()));
  protected readonly caresFor = computed(() => this.data.user().caresFor);
  protected readonly person = computed(() => {
    const person = this.caresFor();
    return person ? `${person.name} (${this.i18n.t(`relation.${person.relation}`)})` : '';
  });
  protected readonly nextVisits = computed(() => this.data.upcoming().slice(0, 4));

  protected readonly lastMessage = computed(() => {
    const conv = this.data.conversations().find((c) => c.unread > 0) ?? this.data.conversations()[0];
    const msg = conv.messages.filter((m) => !m.fromMe).at(-1);
    return { conv, text: msg?.text ?? '' };
  });
}
