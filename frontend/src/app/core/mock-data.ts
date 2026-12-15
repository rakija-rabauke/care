// Types of the API and example messages until the backend has them, see docs/backend-api.md.
// User-generated content (titles, notes, messages) is not translated.

import { toIso } from './format';

export type Role = 'relative' | 'volunteer' | 'self';
export type HelpType = 'company' | 'escort' | 'everyday';
export type VisitStatus = 'confirmed' | 'open' | 'urgent' | 'done' | 'cancelled';
export type Weekday = 'mo' | 'tu' | 'we' | 'th' | 'fr' | 'sa' | 'su';
export type DayPart = 'morning' | 'afternoon' | 'evening';
export type Relation = 'mother' | 'father' | 'partner' | 'grandparent' | 'neighbour' | 'other';

export interface CaredPerson {
  id: number;
  name: string;
  relation: Relation;
  address: string;
  district: string;
}

export const TODAY = toIso(new Date());

/** Another user with a shortened name */
export interface UserRef {
  id: number;
  name: string;
}

export interface HelpRequest {
  id: number;
  type: HelpType;
  title: string;
  date: string;
  start: string;
  end: string;
  caredPersonId: number;
  forPerson: string;
  requester: UserRef;
  district: string;
  /** Only for volunteers */
  distanceKm: number | null;
  /** Only for the family and the volunteer who has accepted */
  address: string | null;
  note: string;
  helper: UserRef | null;
  status: VisitStatus;
  invited: number[];
  destination: string | null;
  createdAt: string;
  updatedAt: string | null;
}

/** Open request in the list and on the map */
export type NearbyRequest = Pick<
  HelpRequest,
  'id' | 'type' | 'title' | 'date' | 'start' | 'end' | 'forPerson' | 'district' | 'status' | 'createdAt' | 'updatedAt'
> & { distanceKm: number; area: [number, number] };

export interface HelperSummary extends UserRef {
  distanceKm: number | null;
  district: string;
}

export interface Helper extends HelperSummary {
  about: string;
  types: HelpType[];
  availability: Record<Weekday, DayPart[]>;
}

export interface Message {
  fromMe: boolean;
  author: string;
  time: string;
  text: string;
}

export interface Conversation {
  id: string;
  name: string;
  initials: string;
  helperId: number | null;
  requestId: number | null;
  unread: number;
  lastDate: string;
  messages: Message[];
}

export interface UserProfile {
  firstName: string;
  fullName: string;
  initials: string;
  email: string;
  phone: string;
  district: string;
  points?: number;
  visits?: number;
  familyName?: string;
  familyPhone?: string;
}

/** Example chats of the demo account James S., until the backend has messages */
export const CONVERSATIONS: Conversation[] = [
  {
    id: 'isabella',
    name: 'Isabella M.',
    initials: 'IM',
    helperId: null,
    requestId: null,
    unread: 1,
    lastDate: '2026-12-14',
    messages: [
      { fromMe: false, author: 'Isabella', time: '10:12', text: 'Hallo James, ich habe Ihre Anfrage für Donnerstag gesehen. Ich komme gerne!' },
      { fromMe: true, author: 'James', time: '10:20', text: 'Danke! Eva freut sich schon. Bitte läuten Sie zweimal, sie hört schlecht.' },
      { fromMe: false, author: 'Isabella', time: '10:24', text: 'Mache ich. Soll ich ein Kartenspiel mitbringen?' },
      { fromMe: true, author: 'James', time: '10:31', text: 'Gerne, sie spielt am liebsten Uno.' },
    ],
  },
  {
    id: 'thomas',
    name: 'Thomas K.',
    initials: 'TK',
    helperId: null,
    requestId: null,
    unread: 0,
    lastDate: '2026-12-13',
    messages: [{ fromMe: false, author: 'Thomas', time: '16:05', text: 'Ich hole Eva um 9:15 Uhr ab.' }],
  },
];
