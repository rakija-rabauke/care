import { Lang } from '../../core/i18n/i18n';

export type FaqTopic = 'relatives' | 'safety' | 'volunteers';

export interface FaqItem {
  topic: FaqTopic;
  question: string;
  answer: string;
}

export const FAQ_REVIEW = {
  date: '2026-12-01',
  name: 'Barbara Lindner',
  role: {
    de: 'diplomierte Pflegefachkraft (DGKP) und Demenz-Fachberaterin',
    en: 'registered nurse and dementia care specialist',
  } satisfies Record<Lang, string>,
};

export const FAQ_TOPICS: Record<Lang, Record<FaqTopic, string>> = {
  de: { relatives: 'Für Angehörige', safety: 'Sicherheit & Datenschutz', volunteers: 'Für Helfer:innen' },
  en: { relatives: 'For families', safety: 'Safety & privacy', volunteers: 'For volunteers' },
};

export const FAQ_ITEMS: Record<Lang, FaqItem[]> = {
  de: [
    { topic: 'relatives', question: 'Was kostet C.A.R.E.?', answer: 'Nichts. C.A.R.E. ist gemeinnützig. Die Helfer:innen arbeiten freiwillig und bekommen kein Geld.' },
    { topic: 'relatives', question: 'Wie finde ich eine Helferin oder einen Helfer?', answer: 'Klicken Sie auf „Hilfe anfragen“ und beantworten Sie drei kurze Fragen. Wir schlagen Ihnen dann geprüfte Helfer:innen in Ihrer Nähe vor.' },
    { topic: 'relatives', question: 'Kann ich eine Anfrage für meine Mutter oder meinen Vater stellen?', answer: 'Ja. Im Profil können Sie unter „Ich kümmere mich um“ eine oder mehrere Personen hinzufügen. Bei jeder Anfrage wählen Sie aus, für wen sie ist.' },
    { topic: 'safety', question: 'Wie prüft C.A.R.E. die Helfer:innen?', answer: 'Jede Person zeigt einen Ausweis, legt eine Strafregisterbescheinigung vor und macht eine kurze Schulung zum Thema Demenz. Erst dann ist sie in der Suche sichtbar.' },
    { topic: 'safety', question: 'Wer sieht meine Adresse?', answer: 'Öffentlich zeigen wir nur den Stadtteil. Die genaue Adresse sieht nur die Person, die Ihre Anfrage angenommen hat.' },
    { topic: 'volunteers', question: 'Wie viel Zeit muss ich mitbringen?', answer: 'So viel, wie Sie möchten. Sie suchen sich selbst aus, wann und wie oft Sie helfen.' },
    { topic: 'volunteers', question: 'Was passiert, wenn ich absagen muss?', answer: 'Sagen Sie bitte so früh wie möglich in der App ab. Die Familie wird sofort informiert und wir schlagen andere Helfer:innen vor.' },
  ],
  en: [
    { topic: 'relatives', question: 'What does C.A.R.E. cost?', answer: 'Nothing. C.A.R.E. is a non-profit. Our volunteers help for free and are not paid.' },
    { topic: 'relatives', question: 'How do I find a volunteer?', answer: 'Click “Request help” and answer three short questions. We will then suggest checked volunteers near you.' },
    { topic: 'relatives', question: 'Can I make a request for my mother or father?', answer: 'Yes. In your profile, add one or more people under “I am caring for”. For each request, you choose who it is for.' },
    { topic: 'safety', question: 'How does C.A.R.E. check volunteers?', answer: 'Every volunteer shows an ID, provides a police clearance certificate and completes a short dementia training. Only then are they visible in search.' },
    { topic: 'safety', question: 'Who can see my address?', answer: 'Publicly we only show the district. Only the person who accepted your request can see the exact address.' },
    { topic: 'volunteers', question: 'How much time do I need?', answer: 'As much as you like. You choose when and how often you help.' },
    { topic: 'volunteers', question: 'What happens if I have to cancel?', answer: 'Please cancel in the app as early as possible. The family is informed right away and we suggest other volunteers.' },
  ],
};
