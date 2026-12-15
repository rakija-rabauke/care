import {HttpClient} from '@angular/common/http';
import {Injectable, computed, effect, inject, signal, untracked} from '@angular/core';
import {firstValueFrom} from 'rxjs';
import { CONVERSATIONS, CaredPerson, Conversation, HelpRequest, HelpType, NearbyRequest, Role, TODAY, UserProfile } from './mock-data';
import {BadgeGroup, HOUR_BASE_MILESTONES, VISIT_BASE_MILESTONES, buildBadgeGroup} from './badges';
import {HELP_TYPES} from './help-types';
import {Auth} from './auth';
import {initials, messageTime, toIso} from './format';
import {I18n} from './i18n/i18n';
import {poll} from './polling';
import {Support} from './support';

const DAY_MS = 24 * 60 * 60 * 1000;
export const TEAM_CONVERSATION = 'team';
/** Largest radius of the filter on the page with the requests nearby */
const MAX_RADIUS_KM = 5;

interface Stats {
  points: number;
  visits: Record<HelpType, number>;
  hours: number;
}
const NO_STATS: Stats = {points: 0, visits: {company: 0, escort: 0, everyday: 0}, hours: 0};

/** Answer of /api/nearby */
type NearbyDto = Omit<NearbyRequest, 'date' | 'start' | 'end' | 'status' | 'area'> & {
  startsAt: string;
  endsAt: string;
  lat: number;
  lng: number;
};

@Injectable({providedIn: 'root'})
export class Data {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(Auth);
  private readonly i18n = inject(I18n);
  private readonly support = inject(Support);
  readonly role = computed<Role>(() => {
    const role = this.auth.user()?.role;
    return !role || role === 'organisation' || role === 'admin' ? 'relative' : role;
  });
  readonly user = computed<UserProfile>(() => {
    const me = this.auth.user();
    const fullName = me?.fullName.trim() ?? '';
    const names = fullName.split(/\s+/).filter(Boolean);
    return {
      firstName: names[0] ?? '',
      fullName,
      initials: initials(fullName),
      email: me?.email ?? '',
      phone: '', // not returned by /api/me yet
      district: '',
      points: this.stats().points,
      visits: this.volunteerStats().totalVisits
    };
  });

  /** Admins and organisations have no requests */
  private readonly userId = computed(() => {
    const user = this.auth.user();
    return user && user.role !== 'organisation' && user.role !== 'admin' ? user.id : null;
  });
  private loads = 0;
  /** False until the data of the user has been loaded for the first time */
  readonly loaded = signal(false);
  readonly caresFor = signal<CaredPerson[]>([]);
  readonly requests = signal<HelpRequest[]>([]);
  private readonly nearby = signal<NearbyRequest[]>([]);
  private readonly stats = signal<Stats>(NO_STATS);
  private readonly mockConversations = signal<Conversation[]>(structuredClone(CONVERSATIONS));
  private readonly teamConversation = computed<Conversation>(() => {
    const messages = this.support.messages();
    const last = messages.at(-1);
    return {
      id: TEAM_CONVERSATION,
      name: 'C.A.R.E. Team',
      initials: 'CA',
      helperId: null,
      requestId: null,
      unread: this.support.unread(),
      lastDate: last ? toIso(new Date(last.sentAt)) : '',
      messages: messages.map((m) => ({
        fromMe: !m.fromTeam,
        author: m.fromTeam ? 'C.A.R.E. Team' : this.user().firstName,
        time: messageTime(m.sentAt, this.i18n.locale()),
        text: m.text,
      })),
    };
  });

  readonly conversations = computed(() =>
    this.auth.user()?.email === 'james.s@beispiel.at' ? [...this.mockConversations(), this.teamConversation()] : [this.teamConversation()],
  );
  readonly ratedVisits = signal<number[]>([]);

  readonly visitsOfUser = computed(() => this.requests().filter((r) => r.status !== 'cancelled'));
  readonly cancelledRequests = computed(() => this.requests().filter((r) => r.status === 'cancelled'));

  readonly upcoming = computed(() => this.visitsOfUser().filter((r) => r.status !== 'done' && r.date >= TODAY));

  /** Requests nearby that still need a volunteer, urgent ones first */
  readonly openNearby = computed(() =>
    [...this.nearby()].sort((a, b) => Number(b.status === 'urgent') - Number(a.status === 'urgent')),
  );

  readonly unreadMessages = computed(() => this.conversations().reduce((sum, c) => sum + c.unread, 0));

  readonly volunteerStats = computed(() => {
    const {visits: counts, hours} = this.stats();
    const totalVisits = counts.company + counts.escort + counts.everyday;

    const groups: BadgeGroup[] = [
      ...HELP_TYPES.map((type) =>
        buildBadgeGroup(type, counts[type], VISIT_BASE_MILESTONES, 50),
      ),
      buildBadgeGroup('hours', hours, HOUR_BASE_MILESTONES, 500, 'h'),
    ];

    const latestUnlocked = groups
      .map((g) => {
        const unlocked = g.badges.filter((b) => b.status === 'unlocked');
        const top = unlocked[unlocked.length - 1];
        return top ? {category: g.category, badge: top} : null;
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    return {counts, totalVisits, hours, groups, latestUnlocked};
  });

  constructor() {
    effect(() => {
      this.userId();
      untracked(() => this.reset());
    });
    poll(this.userId, () => void this.load());
  }

  // The actions reject with the HttpErrorResponse if the backend refuses them.

  async addCaredPerson(person: Omit<CaredPerson, 'id'>): Promise<void> {
    await firstValueFrom(this.http.post('/api/cared-persons', person));
    await this.load();
  }

  async createRequest(
    input: Pick<HelpRequest, 'caredPersonId' | 'type' | 'title' | 'date' | 'start' | 'end' | 'note' | 'destination'>,
  ): Promise<number> {
    const {id} = await firstValueFrom(this.http.post<HelpRequest>('/api/requests', input));
    await this.load();
    return id;
  }

  async invite(requestId: number, helperId: number): Promise<void> {
    await firstValueFrom(this.http.put(`/api/requests/${requestId}/invitations/${helperId}`, null));
    await this.load();
  }

  /** The volunteer accepts a request */
  async accept(requestId: number): Promise<void> {
    await firstValueFrom(this.http.post(`/api/nearby/${requestId}/accept`, null));
    await this.load();
  }

  /** Relatives can withdraw a request until the day of the visit, also if somebody has accepted it. */
  canCancel(request: HelpRequest): boolean {
    return (
      this.role() === 'relative' && request.status !== 'done' && request.status !== 'cancelled' && request.date >= TODAY
    );
  }

  async cancel(requestId: number): Promise<void> {
    await firstValueFrom(this.http.post(`/api/requests/${requestId}/cancel`, null));
    await this.load();
  }

  /** Volunteers can cancel an accepted visit until 24 hours before it starts. */
  canWithdraw(request: HelpRequest): boolean {
    const start = new Date(`${request.date}T${request.start}`);
    return this.isMyVisit(request) && request.status === 'confirmed' && start.getTime() - Date.now() >= DAY_MS;
  }

  /** The request is open again, so that somebody else can accept it */
  async withdraw(requestId: number): Promise<void> {
    await firstValueFrom(this.http.delete(`/api/nearby/${requestId}/accept`));
    await this.load();
  }

  /** True if the request was accepted by the logged-in volunteer */
  isMyVisit(request: HelpRequest): boolean {
    return !!request.helper && request.helper.id === this.auth.user()?.id;
  }

  rate(requestId: number): void {
    this.ratedVisits.update((ids) => [...ids, requestId]);
  }

  /** A past visit with a volunteer that has not been rated yet. */
  canRate(request: HelpRequest): boolean {
    return (
      this.role() !== 'self' && request.status !== 'cancelled' && request.helper !== null && request.date <= TODAY && !this.ratedVisits().includes(request.id)
    );
  }

  request(id: number): HelpRequest | undefined {
    return this.requests().find((r) => r.id === id);
  }

  conversation(id: string): Conversation | undefined {
    return this.conversations().find((c) => c.id === id);
  }

  /** Rejects if the message could not be sent */
  async sendMessage(conversationId: string, text: string): Promise<void> {
    if (conversationId === TEAM_CONVERSATION) return this.support.send(text);
    const time = new Intl.DateTimeFormat('de-AT', {hour: '2-digit', minute: '2-digit'}).format(new Date());
    this.mockConversations.update((list) =>
      list.map((c) =>
        c.id === conversationId
          ? {...c, messages: [...c.messages, {fromMe: true, author: this.user().firstName, time, text}]}
          : c,
      ),
    );
  }

  markRead(conversationId: string): void {
    if (conversationId === TEAM_CONVERSATION) {
      void this.support.markRead();
      return;
    }
    this.mockConversations.update((list) => list.map((c) => (c.id === conversationId && c.unread ? {...c, unread: 0} : c)));
  }

  private async load(): Promise<void> {
    const run = ++this.loads;
    const role = this.role();
    const get = <T>(url: string) => firstValueFrom(this.http.get<T>(url));
    try {
      const [requests, persons, nearby, stats] = await Promise.all([
        get<HelpRequest[]>('/api/requests'),
        role === 'relative' ? get<CaredPerson[]>('/api/cared-persons') : [],
        role === 'volunteer' && this.auth.user()?.approved ? get<NearbyDto[]>(`/api/nearby?radiusKm=${MAX_RADIUS_KM}`) : [],
        role === 'volunteer' ? get<Stats>('/api/me/stats') : NO_STATS,
      ]);
      // a newer load or another login has replaced this one
      if (run !== this.loads) return;
      this.requests.set(requests);
      this.caresFor.set(persons);
      this.nearby.set(nearby.map(toNearby));
      this.stats.set(stats);
      this.loaded.set(true);
    } catch {
      // keep the last state, the next poll tries again
    }
  }

  private reset(): void {
    this.loads++;
    this.loaded.set(false);
    this.requests.set([]);
    this.caresFor.set([]);
    this.nearby.set([]);
    this.stats.set(NO_STATS);
  }
}

function toNearby({startsAt, endsAt, lat, lng, ...request}: NearbyDto): NearbyRequest {
  const [date, start] = viennaTime(startsAt);
  return {
    ...request,
    date,
    start,
    end: viennaTime(endsAt)[1],
    status: new Date(startsAt).getTime() - Date.now() < DAY_MS ? 'urgent' : 'open',
    area: [lat, lng],
  };
}

/** Date and time in Austria, e.g. ['2026-12-17', '17:00']. The Swedish format is the same as ISO. */
function viennaTime(instant: string): string[] {
  return new Date(instant)
    .toLocaleString('sv-SE', {timeZone: 'Europe/Vienna', dateStyle: 'short', timeStyle: 'short'})
    .split(' ');
}
