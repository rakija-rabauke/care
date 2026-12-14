import {Injectable, computed, inject, signal} from '@angular/core';
import { CARED_PERSONS, CONVERSATIONS, CaredPerson, Conversation, HELPERS, HelpRequest, HelpType, Helper, REQUESTS, Role, TODAY, USERS, UserProfile } from './mock-data';
import {BadgeGroup, HOUR_BASE_MILESTONES, VISIT_BASE_MILESTONES, buildBadgeGroup, durationHours} from './badges';
import {HELP_TYPES} from './help-types';
import {Auth} from './auth';
import {initials, messageTime, toIso} from './format';
import {I18n} from './i18n/i18n';
import {Support} from './support';

const VOLUNTEER_ID = 'isabella';
const DAY_MS = 24 * 60 * 60 * 1000;
export const TEAM_CONVERSATION = 'team';
/** Map position for requests of persons without coordinates */
const DEFAULT_AREA: [number, number] = [48.3115, 14.2865];

const byDate = (a: HelpRequest, b: HelpRequest) => (a.date + a.start).localeCompare(b.date + b.start);

@Injectable({providedIn: 'root'})
export class Data {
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
      district: ''
    };
  });

  private readonly caredPersons = signal<CaredPerson[]>(structuredClone(CARED_PERSONS));
  readonly caresFor = computed(() => (this.role() === 'relative' ? this.caredPersons() : []));

  readonly helpers: Helper[] = HELPERS;
  readonly requests = signal<HelpRequest[]>(structuredClone(REQUESTS));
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
    this.auth.isOrganisation() ? [this.teamConversation()] : [...this.mockConversations(), this.teamConversation()],
  );
  readonly ratedVisits = signal<number[]>([]);

  private readonly requestsOfUser = computed(() => {
    const role = this.role();
    return this.requests()
      .filter((r) =>
        role === 'relative' ? r.ownedByMe : role === 'volunteer' ? r.helperId === VOLUNTEER_ID : r.forPerson === 'Maria',
      )
      .sort(byDate);
  });

  readonly visitsOfUser = computed(() => this.requestsOfUser().filter((r) => r.status !== 'cancelled'));
  readonly cancelledRequests = computed(() => this.requestsOfUser().filter((r) => r.status === 'cancelled'));

  readonly upcoming = computed(() => this.visitsOfUser().filter((r) => r.status !== 'done' && r.date >= TODAY));

  /** Requests nearby that still need a volunteer, urgent ones first */
  readonly openNearby = computed(() =>
    this.requests()
      .filter((r) => r.helperId === null && (r.status === 'open' || r.status === 'urgent') && r.date >= TODAY)
      .sort((a, b) => Number(b.status === 'urgent') - Number(a.status === 'urgent') || byDate(a, b)),
  );

  readonly unreadMessages = computed(() => this.conversations().reduce((sum, c) => sum + c.unread, 0));

  readonly volunteerStats = computed(() => {
    const volunteer = USERS.volunteer;
    const counts: Record<HelpType, number> = {
      company: volunteer.baselineVisits?.company ?? 0,
      escort: volunteer.baselineVisits?.escort ?? 0,
      everyday: volunteer.baselineVisits?.everyday ?? 0,
    };
    let hours = volunteer.baselineHours ?? 0;

    const doneRequests = this.requests().filter(
      (r) => r.helperId === VOLUNTEER_ID && r.status === 'done',
    );

    for (const r of doneRequests) {
      counts[r.type] += 1;
      hours += durationHours(r.start, r.end);
    }

    const totalVisits = counts['company'] + counts['escort'] + counts['everyday'];
    const roundedHours = Math.round(hours * 10) / 10;

    const groups: BadgeGroup[] = [
      ...HELP_TYPES.map((type) =>
        buildBadgeGroup(type, counts[type], VISIT_BASE_MILESTONES, 50),
      ),
      buildBadgeGroup('hours', roundedHours, HOUR_BASE_MILESTONES, 500, 'h'),
    ];

    const latestUnlocked = groups
      .map((g) => {
        const unlocked = g.badges.filter((b) => b.status === 'unlocked');
        const top = unlocked[unlocked.length - 1];
        return top ? {category: g.category, badge: top} : null;
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    return {counts, totalVisits, hours: roundedHours, groups, latestUnlocked};
  });

  addCaredPerson(person: Omit<CaredPerson, 'id' | 'area'>): void {
    this.caredPersons.update((list) => [...list, {...person, id: Math.max(0, ...list.map((p) => p.id)) + 1}]);
  }

  createRequest(
    input: Pick<HelpRequest, 'type' | 'title' | 'date' | 'start' | 'end' | 'note' | 'destination'> & {
      person: CaredPerson
    },
  ): number {
    const id = Math.max(...this.requests().map((r) => r.id)) + 1;
    const {person, ...request} = input;
    this.requests.update((list) => [
      ...list,
      {
        ...request,
        id,
        forPerson: person.name,
        requester: this.user().fullName,
        district: person.district,
        distanceKm: 0,
        address: person.address,
        helperId: null,
        status: 'open',
        ownedByMe: true,
        invited: [],
        area: person.area ?? DEFAULT_AREA,
        createdAt: nowIso(),
      },
    ]);
    return id;
  }

  invite(requestId: number, helperId: string): void {
    this.updateRequest(requestId, (r) => ({...r, invited: [...new Set([...r.invited, helperId])]}));
  }

  /** The volunteer accepts a request */
  accept(requestId: number): void {
    this.updateRequest(requestId, (r) => ({...r, helperId: VOLUNTEER_ID, status: 'confirmed'}));
  }

  /** Relatives can withdraw a request until the day of the visit, also if somebody has accepted it. */
  canCancel(request: HelpRequest): boolean {
    return (
      this.role() === 'relative' &&
      request.ownedByMe &&
      request.status !== 'done' &&
      request.status !== 'cancelled' &&
      request.date >= TODAY
    );
  }

  cancel(requestId: number): void {
    this.updateRequest(requestId, (r) => (this.canCancel(r) ? {...r, status: 'cancelled'} : r));
  }

  /** Volunteers can cancel an accepted visit until 24 hours before it starts. */
  canWithdraw(request: HelpRequest): boolean {
    const now = new Date(`${TODAY}T${nowIso().slice(11)}`);
    const start = new Date(`${request.date}T${request.start}`);
    return (
      this.role() === 'volunteer' &&
      this.isMyVisit(request) &&
      request.status === 'confirmed' &&
      start.getTime() - now.getTime() >= DAY_MS
    );
  }

  /** The request is open again, so that somebody else can accept it */
  withdraw(requestId: number): void {
    this.updateRequest(requestId, (r) =>
      this.canWithdraw(r) ? {...r, helperId: null, status: 'open', invited: r.invited.filter((id) => id !== VOLUNTEER_ID)} : r,
    );
  }

  /** True if the request was accepted by the logged-in volunteer */
  isMyVisit(request: HelpRequest): boolean {
    return request.helperId === VOLUNTEER_ID;
  }

  rate(requestId: number): void {
    this.ratedVisits.update((ids) => [...ids, requestId]);
  }

  /** A past visit with a volunteer that has not been rated yet. */
  canRate(request: HelpRequest): boolean {
    return (
      this.role() !== 'self' && request.status !== 'cancelled' && request.helperId !== null && request.date <= TODAY && !this.ratedVisits().includes(request.id)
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

  helper(id: string | null): Helper | undefined {
    return this.helpers.find((h) => h.id === id);
  }

  private updateRequest(id: number, change: (r: HelpRequest) => HelpRequest): void {
    this.requests.update((list) => list.map((r) => (r.id === id ? {...change(r), updatedAt: nowIso()} : r)));
  }
}

/** Local date-time without seconds */
function nowIso(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}
