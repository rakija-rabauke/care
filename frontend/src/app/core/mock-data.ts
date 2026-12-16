// Types of the API, see docs/backend-api.md.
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
  accountEmail: string | null;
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
  /** True if the own side has already rated the visit */
  rated: boolean;
  /** Only for the family, null until the volunteer has written it */
  report: VisitReport | null;
  destination: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export type Mood = 'good' | 'mixed' | 'bad';
export type Food = 'enough' | 'little' | 'nothing';
export type Praise = 'punctual' | 'friendly' | 'patient' | 'informed' | 'listened';

export interface VisitReport {
  tookPlace: boolean;
  mood: Mood | null;
  food: Food | null;
  comment: string;
}

/** Open request in the list and on the map */
export type NearbyRequest = Pick<
  HelpRequest,
  'id' | 'type' | 'title' | 'date' | 'start' | 'end' | 'forPerson' | 'district' | 'status' | 'createdAt' | 'updatedAt'
> & { distanceKm: number; area: [number, number] };

export interface HelperSummary extends UserRef {
  distanceKm: number | null;
  district: string;
  /** Average, null without reviews */
  rating: number | null;
  reviewCount: number;
}

export interface Helper extends HelperSummary {
  about: string;
  types: HelpType[];
  availability: Record<Weekday, DayPart[]>;
  reviews: Review[];
}

export interface Review {
  author: string;
  createdAt: string;
  stars: number;
  good: Praise[];
  text: string;
}

/** Own profile of a volunteer. The address is only sent, the backend does not save it. */
export interface VolunteerProfile {
  about: string;
  address?: string;
  district: string;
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
  requestTitle: string | null;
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
