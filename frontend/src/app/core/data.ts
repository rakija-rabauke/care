import {HttpClient} from '@angular/common/http';
import {Injectable, computed, effect, inject, signal, untracked} from '@angular/core';
import {firstValueFrom} from 'rxjs';
import { CaredPerson, Conversation, Food, HelpRequest, HelpType, Mood, NearbyRequest, Praise, Role, TODAY, UserProfile, VolunteerProfile } from './mock-data';
import {BadgeGroup, HOUR_BASE_MILESTONES, VISIT_BASE_MILESTONES, buildBadgeGroup} from './badges';
import {HELP_TYPES} from './help-types';
import {Auth} from './auth';
import {initials, messageTime, toIso} from './format';
import {I18n} from './i18n/i18n';
import {poll} from './polling';
import {Support} from './support';

const DAY_MS = 24 * 60 * 60 * 1000;
export const TEAM_CONVERSATION = 'team';
/** Everything the backend offers, the page with the requests nearby filters it */
const MAX_RADIUS_KM = 50;
export const NEARBY_KM = 5;
/** Default radius of the page with the requests nearby, the start page counts the same requests */
export const DEFAULT_RADIUS_KM = 2;

interface Stats {
  points: number;
  visits: Record<HelpType, number>;
  hours: number;
}
const NO_STATS: Stats = {points: 0, visits: {company: 0, escort: 0, everyday: 0}, hours: 0};

/** Answer of /api/conversations */
interface ConversationDto {
  userId: number;
  name: string;
  role: Role;
  requestTitle: string | null;
  unread: number;
  messages: { id: number; fromMe: boolean; text: string; sentAt: string }[];
}

export interface RatingInput {
  stars: number;
  good: Praise[];
  comment: string;
  isPublic: boolean;
}

export interface ReportInput {
  tookPlace: boolean;
  stars: number;
  mood: Mood | null;
  food: Food | null;
  comment: string;
}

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
      phone: me?.phone ?? '',
      district: '',
      points: this.stats().points,
      visits: this.volunteerStats().totalVisits,
      familyName: me?.familyContact?.name,
      familyPhone: me?.familyContact?.phone ?? undefined,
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
  private readonly chats = signal<ConversationDto[]>([]);
  /** Opened, but nothing has been written yet */
  private readonly newChat = signal<ConversationDto | null>(null);
  private readonly teamConversation = computed<Conversation>(() => {
    const messages = this.support.messages();
    const last = messages.at(-1);
    return {
      id: TEAM_CONVERSATION,
      name: 'C.A.R.E. Team',
      initials: 'CA',
      helperId: null,
      requestTitle: null,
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

  readonly conversations = computed(() => {
    const chats = this.chats();
    const newChat = this.newChat();
    const all = newChat && !chats.some((c) => c.userId === newChat.userId) ? [newChat, ...chats] : chats;
    return [...all.map((c) => this.toConversation(c)), this.teamConversation()];
  });

  /** The person with dementia only sees who is coming, not the requests that still wait for a volunteer */
  readonly visitsOfUser = computed(() =>
    this.requests().filter((r) => (this.role() === 'self' ? r.status === 'confirmed' : r.status !== 'cancelled')),
  );
  readonly cancelledRequests = computed(() => this.requests().filter((r) => r.status === 'cancelled'));

  readonly upcoming = computed(() => this.visitsOfUser().filter((r) => r.status !== 'done' && r.date >= TODAY));

  /** Requests nearby that still need a volunteer, urgent ones first */
  readonly openNearby = computed(() =>
    [...this.nearby()].sort((a, b) => Number(b.status === 'urgent') - Number(a.status === 'urgent')),
  );

  readonly nearbyCount = computed(() => this.nearby().filter((r) => r.distanceKm <= DEFAULT_RADIUS_KM).length);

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

  async addCaredPerson(person: Omit<CaredPerson, 'id' | 'accountEmail'>): Promise<void> {
    await firstValueFrom(this.http.post('/api/cared-persons', person));
    await this.load();
  }

  /** Creates an account for the person, or connects one that already exists */
  async setPersonAccount(personId: number, login: { email: string; password: string }, existing: boolean): Promise<void> {
    await firstValueFrom(this.http.request(existing ? 'PUT' : 'POST', `/api/cared-persons/${personId}/account`, {body: login}));
    await this.load();
  }

  /** Number the person with dementia can call from the start page, empty to remove it */
  async savePhone(phone: string): Promise<void> {
    await firstValueFrom(this.http.put('/api/me/phone', {phone}));
    await this.auth.fetchMe();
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

  /** The family rates the volunteer */
  async rate(requestId: number, input: RatingInput): Promise<void> {
    await firstValueFrom(this.http.post(`/api/requests/${requestId}/rating`, input));
    await this.load();
  }

  /** The volunteer tells the family how the visit was */
  async report(requestId: number, input: ReportInput): Promise<void> {
    await firstValueFrom(this.http.post(`/api/requests/${requestId}/report`, input));
    await this.load();
  }

  /** A past visit with a volunteer that has not been rated yet. */
  canRate(request: HelpRequest): boolean {
    return this.role() !== 'self' && request.status === 'done' && !request.rated;
  }

  volunteerProfile(): Promise<VolunteerProfile | null> {
    return firstValueFrom(this.http.get<VolunteerProfile | null>('/api/me/volunteer-profile'));
  }

  async saveVolunteerProfile(profile: VolunteerProfile): Promise<void> {
    await firstValueFrom(this.http.put('/api/me/volunteer-profile', profile));
    await this.auth.fetchMe();
    await this.load();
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
    await firstValueFrom(this.http.post(`/api/conversations/${conversationId}`, {text}));
    await this.load();
  }

  /** Opens a conversation that may not have messages yet. Nothing happens if the two may not write to each other. */
  async openConversation(id: string): Promise<void> {
    try {
      this.newChat.set(await firstValueFrom(this.http.get<ConversationDto>(`/api/conversations/${id}`)));
    } catch {
      // the page shows the list
    }
  }

  async markRead(conversationId: string): Promise<void> {
    if (conversationId === TEAM_CONVERSATION) return this.support.markRead();
    this.chats.update((list) => list.map((c) => (String(c.userId) === conversationId ? {...c, unread: 0} : c)));
    try {
      await firstValueFrom(this.http.post(`/api/conversations/${conversationId}/read`, null));
    } catch {
      // stays unread on the server and is marked again with the next load
    }
  }

  private toConversation(c: ConversationDto): Conversation {
    const last = c.messages.at(-1);
    return {
      id: String(c.userId),
      name: c.name,
      initials: initials(c.name),
      helperId: c.role === 'volunteer' ? c.userId : null,
      requestTitle: c.requestTitle,
      unread: c.unread,
      lastDate: last ? toIso(new Date(last.sentAt)) : '',
      messages: c.messages.map((m) => ({
        fromMe: m.fromMe,
        author: c.name,
        time: messageTime(m.sentAt, this.i18n.locale()),
        text: m.text,
      })),
    };
  }

  private async load(): Promise<void> {
    const run = ++this.loads;
    const role = this.role();
    const get = <T>(url: string) => firstValueFrom(this.http.get<T>(url));
    try {
      // an admin may have approved the account in the meantime
      if (role === 'volunteer' && !this.auth.approved()) await this.auth.fetchMe();
      // the family may have connected the account or changed the phone number
      if (role === 'self') await this.auth.fetchMe();
      const [requests, persons, nearby, stats, chats] = await Promise.all([
        get<HelpRequest[]>('/api/requests'),
        role === 'relative' ? get<CaredPerson[]>('/api/cared-persons') : [],
        role === 'volunteer' && this.auth.approved() ? get<NearbyDto[]>(`/api/nearby?radiusKm=${MAX_RADIUS_KM}`) : [],
        role === 'volunteer' ? get<Stats>('/api/me/stats') : NO_STATS,
        role === 'self' ? [] : get<ConversationDto[]>('/api/conversations'),
      ]);
      // a newer load or another login has replaced this one
      if (run !== this.loads) return;
      this.requests.set(requests);
      this.caresFor.set(persons);
      this.nearby.set(nearby.map(toNearby));
      this.stats.set(stats);
      this.chats.set(chats);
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
    this.chats.set([]);
    this.newChat.set(null);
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
