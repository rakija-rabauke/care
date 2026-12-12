import { Injectable, computed, effect, signal } from '@angular/core';
import { CONVERSATIONS, CaredPerson, Conversation, HELPERS, HelpRequest, Helper, REQUESTS, Role, TODAY, USERS } from './mock-data';

const VOLUNTEER_ID = 'isabella';
const ROLE_KEY = 'care-role';

function readRole(): Role {
  try {
    const stored = localStorage.getItem(ROLE_KEY);
    return stored === 'volunteer' || stored === 'self' ? stored : 'relative';
  } catch {
    return 'relative';
  }
}

const byDate = (a: HelpRequest, b: HelpRequest) => (a.date + a.start).localeCompare(b.date + b.start);

@Injectable({ providedIn: 'root' })
export class Data {
  readonly role = signal<Role>(readRole());
  readonly user = computed(() => USERS[this.role()]);

  readonly helpers: Helper[] = HELPERS;
  readonly requests = signal<HelpRequest[]>(structuredClone(REQUESTS));
  readonly conversations = signal<Conversation[]>(structuredClone(CONVERSATIONS));

  readonly visitsOfUser = computed(() => {
    const role = this.role();
    return this.requests()
      .filter((r) =>
        role === 'relative' ? r.ownedByMe : role === 'volunteer' ? r.helperId === VOLUNTEER_ID : r.forPerson === 'Maria',
      )
      .sort(byDate);
  });

  readonly upcoming = computed(() => this.visitsOfUser().filter((r) => r.status !== 'done' && r.date >= TODAY));

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(ROLE_KEY, this.role());
      } catch {
        // storage not available – the role only applies to this session
      }
    });
  }

  login(role: Role = this.role()): void {
    this.role.set(role);
  }

  createRequest(
    input: Pick<HelpRequest, 'type' | 'title' | 'date' | 'start' | 'end' | 'note' | 'destination'> & { person: CaredPerson },
  ): number {
    const id = Math.max(...this.requests().map((r) => r.id)) + 1;
    const user = USERS.relative;
    const { person, ...request } = input;
    this.requests.update((list) => [
      ...list,
      {
        ...request,
        id,
        forPerson: person.name,
        requester: user.fullName,
        district: user.district,
        distanceKm: 0,
        address: person.address,
        helperId: null,
        status: 'open',
        ownedByMe: true,
        invited: [],
        area: [48.3115, 14.2865],
        createdAt: nowIso(),
      },
    ]);
    return id;
  }

  helper(id: string | null): Helper | undefined {
    return this.helpers.find((h) => h.id === id);
  }
}

/** Local date-time without seconds */
function nowIso(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}
