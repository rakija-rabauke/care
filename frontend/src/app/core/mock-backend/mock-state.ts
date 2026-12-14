import { Activity } from '../activities';
import { AdminUser } from '../admin';
import { Certificate } from '../certificates';
import { Faq } from '../faqs';
import { toIso } from '../format';
import { SupportMessage } from '../support';
import { Training } from '../trainings';

// Example data for the functions the backend does not have yet, see docs/backend-api.md

export type MockAccount = Omit<AdminUser, 'certificates'>;

export interface MockState {
  nextId: number;
  accounts: MockAccount[];
  faqs: Faq[];
  trainings: Training[];
  activities: (Activity & { organisationId: number })[];
  certificates: (Certificate & { organisationId: number })[];
  messages: (SupportMessage & { userId: number })[];
}

/** Ids of the example accounts. */
const ADMIN = 900001;
const ORGANISATION = 900002;
const NEW_ORGANISATION = 900003;
const VOLUNTEER = 900004;
const RELATIVE = 900005;

const inDays = (days: number): string => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toIso(date);
};

const account = (id: number, email: string, role: MockAccount['role'], fullName: string, approved = true): MockAccount => ({
  id,
  email,
  role,
  fullName,
  approved,
  blocked: false,
  createdAt: '2026-12-01T09:00:00Z',
});

const FAQS: Faq[] = [
  {
    id: 1,
    topic: 'relatives',
    questionDe: 'Was kostet C.A.R.E.?',
    answerDe: 'Nichts. C.A.R.E. ist gemeinnützig. Die Helfer:innen arbeiten freiwillig und bekommen kein Geld.',
    questionEn: 'What does C.A.R.E. cost?',
    answerEn: 'Nothing. C.A.R.E. is a non-profit. Our volunteers help for free and are not paid.',
    updatedBy: null,
    updatedAt: null,
  },
  {
    id: 2,
    topic: 'relatives',
    questionDe: 'Wie finde ich eine Helferin oder einen Helfer?',
    answerDe: 'Klicken Sie auf „Hilfe anfragen“ und beantworten Sie drei kurze Fragen. Wir schlagen Ihnen dann geprüfte Helfer:innen in Ihrer Nähe vor.',
    questionEn: 'How do I find a volunteer?',
    answerEn: 'Click “Request help” and answer three short questions. We will then suggest checked volunteers near you.',
    updatedBy: null,
    updatedAt: null,
  },
  {
    id: 3,
    topic: 'relatives',
    questionDe: 'Kann ich eine Anfrage für meine Mutter oder meinen Vater stellen?',
    answerDe: 'Ja. Im Profil können Sie unter „Ich kümmere mich um“ eine oder mehrere Personen hinzufügen. Bei jeder Anfrage wählen Sie aus, für wen sie ist.',
    questionEn: 'Can I make a request for my mother or father?',
    answerEn: 'Yes. In your profile, add one or more people under “I am caring for”. For each request, you choose who it is for.',
    updatedBy: null,
    updatedAt: null,
  },
  {
    id: 4,
    topic: 'safety',
    questionDe: 'Wie prüft C.A.R.E. die Helfer:innen?',
    answerDe: 'Jede Person zeigt einen Ausweis, legt eine Strafregisterbescheinigung vor und macht eine kurze Schulung zum Thema Demenz. Erst dann ist sie in der Suche sichtbar.',
    questionEn: 'How does C.A.R.E. check volunteers?',
    answerEn: 'Every volunteer shows an ID, provides a police clearance certificate and completes a short dementia training. Only then are they visible in search.',
    updatedBy: null,
    updatedAt: null,
  },
  {
    id: 5,
    topic: 'safety',
    questionDe: 'Wer sieht meine Adresse?',
    answerDe: 'Öffentlich zeigen wir nur den Stadtteil. Die genaue Adresse sieht nur die Person, die Ihre Anfrage angenommen hat.',
    questionEn: 'Who can see my address?',
    answerEn: 'Publicly we only show the district. Only the person who accepted your request can see the exact address.',
    updatedBy: null,
    updatedAt: null,
  },
  {
    id: 6,
    topic: 'volunteers',
    questionDe: 'Wie viel Zeit muss ich mitbringen?',
    answerDe: 'So viel, wie Sie möchten. Sie suchen sich selbst aus, wann und wie oft Sie helfen.',
    questionEn: 'How much time do I need?',
    answerEn: 'As much as you like. You choose when and how often you help.',
    updatedBy: null,
    updatedAt: null,
  },
  {
    id: 7,
    topic: 'volunteers',
    questionDe: 'Was passiert, wenn ich absagen muss?',
    answerDe: 'Sagen Sie bitte so früh wie möglich in der App ab. Die Familie wird sofort informiert und wir schlagen andere Helfer:innen vor.',
    questionEn: 'What happens if I have to cancel?',
    answerEn: 'Please cancel in the app as early as possible. The family is informed right away and we suggest other volunteers.',
    updatedBy: null,
    updatedAt: null,
  },
];

export const initialState = (): MockState => ({
  nextId: 910000,
  accounts: [
    account(ADMIN, 'admin@beispiel.at', 'admin', 'C.A.R.E. Team'),
    account(ORGANISATION, 'organisation@beispiel.at', 'organisation', 'Pflegedienst Beispiel'),
    account(NEW_ORGANISATION, 'neu@beispiel.at', 'organisation', 'Neue Organisation', false),
    account(VOLUNTEER, 'helfer@beispiel.at', 'volunteer', 'Vera Vogel', false),
    account(RELATIVE, 'angehoerige@beispiel.at', 'relative', 'Anna Berger'),
  ],
  faqs: structuredClone(FAQS),
  trainings: [
    {
      id: 1,
      titleDe: 'Beispiel: So sieht ein Trainingsinhalt aus',
      textDe: 'Dieser Text ist ein Platzhalter. Hier stehen später die Inhalte der Organisation.',
      titleEn: 'Example: what training material looks like',
      textEn: 'This text is a placeholder. The material of the organisation will be shown here.',
      updatedBy: 'Pflegedienst Beispiel',
      updatedAt: '2026-12-01T09:00:00Z',
    },
  ],
  activities: [
    {
      id: 1,
      organisationId: ORGANISATION,
      organisation: 'Pflegedienst Beispiel',
      title: 'Gemeinsam singen',
      description: 'Wir singen bekannte Lieder. Angehörige sind willkommen.',
      location: 'Gemeindezentrum Urfahr, Hauptstraße 1, 4040 Linz',
      contact: 'organisation@beispiel.at',
      date: inDays(7),
      start: '14:00',
      end: '15:30',
    },
  ],
  certificates: [
    {
      id: 1,
      organisationId: ORGANISATION,
      organisation: 'Pflegedienst Beispiel',
      volunteer: 'Vera Vogel',
      email: 'helfer@beispiel.at',
      title: 'Demenz verstehen',
      completedOn: '2026-11-20',
    },
  ],
  messages: [
    { id: 1, userId: RELATIVE, fromTeam: false, text: 'Guten Tag, kann ich auch zwei Personen eintragen?', sentAt: '2026-12-14T08:30:00Z', read: false },
  ],
});
