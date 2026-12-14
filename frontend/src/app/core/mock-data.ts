// Mock data until the Spring Boot API is ready.
// User-generated content (titles, notes, messages, reviews) is not translated.

export type Role = 'relative' | 'volunteer' | 'self';
export type HelpType = 'company' | 'escort' | 'everyday';
export type VisitStatus = 'confirmed' | 'open' | 'urgent' | 'done';
export type Weekday = 'mo' | 'tu' | 'we' | 'th' | 'fr' | 'sa' | 'su';
export type DayPart = 'morning' | 'afternoon' | 'evening';
export type Relation = 'mother' | 'father' | 'partner' | 'grandparent' | 'neighbour' | 'other';

export interface CaredPerson {
  id: number;
  name: string;
  relation: Relation;
  address: string;
  district: string;
  area?: [number, number];
}

export const TODAY = '2026-12-14';

export interface HelpRequest {
  id: number;
  type: HelpType;
  title: string;
  date: string; 
  start: string;
  end: string; 
  forPerson: string; 
  requester: string; 
  district: string;
  distanceKm: number;
  address: string; 
  note: string;
  helperId: string | null; 
  status: VisitStatus;
  ownedByMe: boolean; 
  invited: string[]; 
  destination?: string; 
  createdAt: string; 
  updatedAt?: string; 
  area: [number, number]; 
}

export interface Helper {
  id: string;
  name: string;
  initials: string;
  rating: number;
  reviewCount: number;
  distanceKm: number;
  district: string;
  about: string;
  types: HelpType[];
  availability: Record<Weekday, DayPart | null>;
  reviews: { author: string; date: string; stars: number; text: string }[];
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
  helperId: string | null;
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
  baselineVisits?: Record<HelpType, number>;
  baselineHours?: number;
  familyName?: string;
  familyPhone?: string;
}

export const USERS: Record<Role, UserProfile> = {
  relative: {
    firstName: 'James',
    fullName: 'James S.',
    initials: 'JS',
    email: 'james.s@beispiel.at',
    phone: '0660 123 45 67',
    district: 'Linz-Urfahr',
  },
  volunteer: {
    firstName: 'Isabella',
    fullName: 'Isabella M.',
    initials: 'IM',
    email: 'isabella.m@beispiel.at',
    phone: '0664 987 65 43',
    district: 'Linz-Urfahr',
    points: 120,
    visits: 25,
    baselineVisits: { company: 11, escort: 8, everyday: 5 },
    baselineHours: 36,
  },
  self: {
    firstName: 'Maria',
    fullName: 'Maria K.',
    initials: 'MK',
    email: 'maria.k@beispiel.at',
    phone: '0732 55 66 77',
    district: 'Linz-Urfahr',
    familyName: 'Peter',
    familyPhone: '0660 765 43 21',
  },
};

export const CARED_PERSONS: CaredPerson[] = [
  { id: 1, name: 'Eva', relation: 'mother', address: 'Hauptstraße 12, 4040 Linz', district: 'Linz-Urfahr', area: [48.3115, 14.2865] },
  { id: 2, name: 'Josef', relation: 'father', address: 'Wiener Straße 48, 4020 Linz', district: 'Linz-Bulgariplatz', area: [48.2895, 14.3035] },
];

export const HELPERS: Helper[] = [
  {
    id: 'isabella',
    name: 'Isabella M.',
    initials: 'IM',
    rating: 4.9,
    reviewCount: 23,
    distanceKm: 1.2,
    district: 'Linz-Urfahr',
    about:
      'Ich bin Krankenpflegerin und arbeite im Schichtdienst. In meiner Freizeit gehe ich gerne spazieren und spiele Karten. Mit Menschen mit Demenz habe ich durch meinen Beruf viel Erfahrung.',
    types: ['company', 'escort'],
    availability: { mo: null, tu: 'morning', we: null, th: 'evening', fr: null, sa: 'morning', su: 'afternoon' },
    reviews: [
      { author: 'Familie H.', date: '2026-11-20', stars: 5, text: 'Sehr pünktlich und geduldig. Meine Frau hat sich auf den Besuch gefreut.' },
      { author: 'James S.', date: '2026-10-08', stars: 5, text: 'Isabella hat mit meiner Mutter Karten gespielt und mir danach kurz geschrieben, wie es war.' },
    ],
  },
  {
    id: 'thomas',
    name: 'Thomas K.',
    initials: 'TK',
    rating: 4.7,
    reviewCount: 11,
    distanceKm: 1.8,
    district: 'Linz-Urfahr',
    about: 'Ich bin pensionierter Lehrer und habe viel Zeit. Ich begleite gerne zu Terminen und erledige Einkäufe.',
    types: ['escort', 'everyday'],
    availability: { mo: 'morning', tu: 'morning', we: 'morning', th: null, fr: 'morning', sa: null, su: null },
    reviews: [{ author: 'Familie R.', date: '2026-11-02', stars: 5, text: 'Sehr zuverlässig, hat meinen Vater sicher zum Arzt gebracht.' }],
  },
  {
    id: 'sabine',
    name: 'Sabine R.',
    initials: 'SR',
    rating: 4.8,
    reviewCount: 17,
    distanceKm: 2.0,
    district: 'Linz-Pöstlingberg',
    about: 'Ich studiere Soziale Arbeit an der JKU und bringe gerne Abwechslung in den Alltag – mit Spaziergängen, Musik und Gesellschaftsspielen.',
    types: ['company', 'everyday'],
    availability: { mo: 'afternoon', tu: null, we: 'afternoon', th: null, fr: 'afternoon', sa: 'afternoon', su: null },
    reviews: [{ author: 'Familie B.', date: '2026-10-30', stars: 5, text: 'Herzlich und geduldig. Gerne wieder!' }],
  },
];

const EVA = { forPerson: 'Eva', requester: 'James S.', district: 'Linz-Urfahr', address: 'Hauptstraße 12, 4040 Linz', ownedByMe: true, invited: [], area: [48.3115, 14.2865] as [number, number] };
const JOSEF = { forPerson: 'Josef', requester: 'James S.', district: 'Linz-Bulgariplatz', address: 'Wiener Straße 48, 4020 Linz', ownedByMe: true, invited: [], area: [48.2895, 14.3035] as [number, number] };

export const REQUESTS: HelpRequest[] = [
  { ...EVA, id: 1, createdAt: '2026-12-08T09:12', updatedAt: '2026-12-08T18:40', type: 'company', title: 'Brettspielabend mit Eva', date: '2026-12-17', start: '17:00', end: '20:00', distanceKm: 1.2, note: 'Eva spielt gern Brettspiele und erzählt gern vom Backen.', helperId: 'isabella', status: 'confirmed' },
  { ...EVA, id: 2, createdAt: '2026-12-12T08:30', type: 'company', title: 'Spaziergang im Donaupark', date: '2026-12-19', start: '10:00', end: '11:30', distanceKm: 0.8, note: 'Meine Mutter geht gern langsam spazieren und freut sich über ein Gespräch. Bitte holen Sie sie an der Haustür ab.', helperId: null, status: 'open' },
  { ...EVA, id: 3, createdAt: '2026-12-05T16:05', updatedAt: '2026-12-06T10:20', type: 'escort', title: 'Begleitung zur Hausärztin', date: '2026-12-22', start: '09:30', end: '11:00', distanceKm: 1.2, destination: 'Praxis Dr. Huber, Hauptplatz 5, 4020 Linz', note: 'Termin bei Dr. Huber um 10:00 Uhr.', helperId: 'thomas', status: 'confirmed' },
  { ...EVA, id: 4, createdAt: '2026-12-09T11:45', updatedAt: '2026-12-10T08:15', type: 'company', title: 'Kaffee und Kartenspiel', date: '2026-12-24', start: '15:00', end: '17:00', distanceKm: 1.2, note: '', helperId: 'isabella', status: 'confirmed' },
  { ...EVA, id: 5, createdAt: '2026-12-01T14:00', updatedAt: '2026-12-02T09:30', type: 'company', title: 'Brettspielabend im Dezember', date: '2026-12-10', start: '17:00', end: '19:00', distanceKm: 1.2, note: '', helperId: 'isabella', status: 'done' },
  { ...JOSEF, id: 6, createdAt: '2026-12-10T10:20', updatedAt: '2026-12-11T09:00', type: 'everyday', title: 'Gemeinsam einkaufen', date: '2026-12-18', start: '09:00', end: '10:30', distanceKm: 2.6, note: 'Josef hat eine Einkaufsliste vorbereitet.', helperId: 'thomas', status: 'confirmed' },
  { ...JOSEF, id: 7, createdAt: '2026-12-12T15:10', type: 'company', title: 'Schach spielen', date: '2026-12-21', start: '14:00', end: '16:00', distanceKm: 2.6, note: 'Josef spielt seit vielen Jahren Schach.', helperId: null, status: 'open' },
  { id: 10, createdAt: '2026-12-13T19:20', type: 'escort', title: 'Zum Kartenabend ins Gemeindezentrum', destination: 'Gemeindezentrum Urfahr, Hauptstraße 1, 4040 Linz', date: '2026-12-14', start: '18:00', end: '20:00', forPerson: 'Franz', requester: 'Anna F.', district: 'Linz-Urfahr', distanceKm: 0.6, address: 'Leonfeldner Straße 5, 4040 Linz', note: 'Franz möchte nicht allein gehen. Bitte bei der Haustür abholen.', helperId: null, status: 'urgent', ownedByMe: false, invited: [], area: [48.3165, 14.2795] },
  { id: 11, createdAt: '2026-12-11T10:05', type: 'everyday', title: 'Einkauf beim Supermarkt', date: '2026-12-21', start: '09:00', end: '10:00', forPerson: 'Helga', requester: 'Walter B.', district: 'Linz-Urfahr', distanceKm: 1.9, address: 'Rudolfstraße 40, 4040 Linz', note: 'Die Einkaufsliste liegt bereit.', helperId: null, status: 'open', ownedByMe: false, invited: [], area: [48.3075, 14.2725] },
  { id: 20, createdAt: '2026-12-07T13:00', updatedAt: '2026-12-07T17:45', type: 'company', title: 'Karten spielen', date: '2026-12-14', start: '17:00', end: '19:00', forPerson: 'Maria', requester: 'Peter K.', district: 'Linz-Urfahr', distanceKm: 0.9, address: 'Ferihumerstraße 8, 4040 Linz', note: '', helperId: 'isabella', status: 'confirmed', ownedByMe: false, invited: [], area: [48.3135, 14.2905] },
  { id: 21, createdAt: '2026-12-08T08:10', updatedAt: '2026-12-09T12:00', type: 'escort', title: 'Kartenabend im Gemeindezentrum', date: '2026-12-15', start: '18:00', end: '20:00', forPerson: 'Maria', requester: 'Peter K.', district: 'Linz-Urfahr', distanceKm: 0.9, address: 'Ferihumerstraße 8, 4040 Linz', note: '', helperId: 'thomas', status: 'confirmed', ownedByMe: false, invited: [], area: [48.3135, 14.2905] },
];

export const CONVERSATIONS: Conversation[] = [
  {
    id: 'isabella',
    name: 'Isabella M.',
    initials: 'IM',
    helperId: 'isabella',
    requestId: 1,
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
    helperId: 'thomas',
    requestId: 3,
    unread: 0,
    lastDate: '2026-12-13',
    messages: [{ fromMe: false, author: 'Thomas', time: '16:05', text: 'Ich hole Eva um 9:15 Uhr ab.' }],
  },
  {
    id: 'team',
    name: 'C.A.R.E. Team',
    initials: 'CA',
    helperId: null,
    requestId: null,
    unread: 0,
    lastDate: '2026-12-01',
    messages: [{ fromMe: false, author: 'C.A.R.E. Team', time: '09:00', text: 'Willkommen bei C.A.R.E.! Bei Fragen schreiben Sie uns über das Kontaktformular.' }],
  },
];
