// Generated based on Figma Mock-Up
import { ACCOUNT_DE, ACCOUNT_EN } from './texts/account';
import { CALENDAR_DE, CALENDAR_EN } from './texts/calendar';
import { LEGAL_DE, LEGAL_EN } from './texts/legal';
import { MESSAGES_DE, MESSAGES_EN } from './texts/messages';
import { REQUEST_FORM_DE, REQUEST_FORM_EN } from './texts/request-form';
import { REQUESTS_DE, REQUESTS_EN } from './texts/requests';
import { VOLUNTEER_DE, VOLUNTEER_EN } from './texts/volunteer';
import { PROFILE_DE, PROFILE_EN } from './texts/profile';
import { RATING_DE, RATING_EN } from './texts/rating';

// All UI texts in plain language. German is the main language, English the optional extension.
// Always add new texts in BOTH languages.

export const DE = {
  ...LEGAL_DE,
  ...MESSAGES_DE,
  ...ACCOUNT_DE,
  ...CALENDAR_DE,
  ...REQUEST_FORM_DE,
  ...REQUESTS_DE,
  ...VOLUNTEER_DE,
  ...PROFILE_DE,
  ...RATING_DE,
  'app.name': 'C.A.R.E.',
  'app.skip': 'Zum Inhalt springen',
  'logo.home': 'zur Startseite',

  'nav.label': 'Hauptnavigation',
  'nav.start': 'Start',
  'nav.requests': 'Anfragen',
  'nav.calendar': 'Kalender',
  'nav.messages': 'Nachrichten',
  'nav.profile': 'Profil',
  'nav.help': 'Hilfe',
  'nav.menu': 'Menü',
  'nav.youAreHere': 'Sie sind hier',

  'lang.label': 'Sprache / Language',

  'footer.contact': 'Kontakt',
  'footer.imprint': 'Impressum',
  'footer.privacy': 'Datenschutz',
  'footer.accessibility': 'Barrierefreiheit',
  'footer.copy': '© 2026 C.A.R.E. · gemeinnützige Nachbarschaftshilfe',
  'page.contact': 'Kontakt',
  'page.imprint': 'Impressum',
  'page.privacy': 'Datenschutz',
  'page.accessibility': 'Erklärung zur Barrierefreiheit',

  'common.toStart': 'Zur Startseite',

  'status.confirmed': 'Bestätigt',
  'status.open': 'Wartet auf Helfer:in',
  'status.urgent': 'Dringend',
  'status.done': 'Erledigt',
  'visit.time': '{start} – {end} Uhr',
  'visit.nobody': 'Noch niemand zugesagt',
  'visit.comes': '{name} kommt',

  'relation.mother': 'Mutter',
  'relation.father': 'Vater',
  'relation.partner': 'Partner:in',
  'relation.grandparent': 'Großmutter oder Großvater',
  'relation.neighbour': 'Nachbar:in',
  'relation.other': 'Andere Beziehung',

  'start.title': 'Start',
  'start.greeting': 'Guten Tag, {name}',
  'start.today': 'Heute ist {date}. Sie kümmern sich um: {person}.',
  'start.request': 'Hilfe anfragen',
  'start.myRequests': 'Meine Anfragen',
  'requests.title': 'Meine Anfragen',
  'requests.intro': 'Hier sehen Sie alle Anfragen und wer zu Besuch kommt.',
  'requests.waiting': 'Wartet auf Helfer:in',
  'requests.confirmed': 'Bestätigt',
  'requests.past': 'Vergangene Besuche',
  'requests.empty': 'Keine Anfragen.',
  'common.created': 'Erstellt am {date}',
  'common.updated': 'Zuletzt geändert am {date}',
  'start.next': 'Nächste Besuche bei {person}',
  'start.allDates': 'Alle Termine im Kalender',
  'start.editPerson': 'Profil von {person} bearbeiten',
  'start.overview': 'Übersicht',
  'start.newMessage': 'Neue Nachricht',
  'start.toMessages': 'Zu den Nachrichten',
  'start.emergency': 'Bei Notfällen',
  'start.emergencyText': 'Rettung 144 · Ärztenotdienst 141. Der Leitfaden „Was tun, wenn …“ ist bei jedem Besuch sichtbar.',

  'faq.title': 'Häufige Fragen',
  'faq.intro': 'Hier finden Sie Antworten auf die wichtigsten Fragen zu C.A.R.E.',
  'faq.reviewed': 'Zuletzt geprüft am {date}',
  'faq.reviewedBy': 'Fachlich geprüft von {name}, {role}',
  'faq.search': 'In den Fragen suchen',
  'faq.searchHint': 'z. B. „Kosten“ oder „Adresse“',
  'faq.topics': 'Themen',
  'faq.all': 'Alle',
  'faq.results': '{count} Fragen gefunden',
  'faq.result1': '1 Frage gefunden',
  'faq.none': 'Keine passende Frage gefunden. Schreiben Sie uns gerne über das Kontaktformular.',
  'faq.more': 'Ihre Frage ist nicht dabei?',
  'faq.moreText': 'Schreiben Sie uns über das Kontaktformular. Wir antworten Ihnen per E-Mail, meist innerhalb von 2 Werktagen.',
  'faq.write': 'Zum Kontaktformular',

  'page.notFound': 'Seite nicht gefunden',
  'notFound.text': 'Diese Seite gibt es leider nicht. Vielleicht hat sich die Adresse geändert.',
} as const;

export type TranslationKey = keyof typeof DE;

/** The type makes the compiler report every text that is missing in English. */
export const EN: Record<TranslationKey, string> = {
  ...LEGAL_EN,
  ...MESSAGES_EN,
  ...ACCOUNT_EN,
  ...CALENDAR_EN,
  ...REQUEST_FORM_EN,
  ...REQUESTS_EN,
  ...VOLUNTEER_EN,
  ...PROFILE_EN,
  ...RATING_EN,
  'app.name': 'C.A.R.E.',
  'app.skip': 'Skip to content',
  'logo.home': 'go to the home page',

  'nav.label': 'Main navigation',
  'nav.start': 'Home',
  'nav.requests': 'Requests',
  'nav.calendar': 'Calendar',
  'nav.messages': 'Messages',
  'nav.profile': 'Profile',
  'nav.help': 'Help',
  'nav.menu': 'Menu',
  'nav.youAreHere': 'You are here',

  'lang.label': 'Sprache / Language',

  'footer.contact': 'Contact',
  'footer.imprint': 'Imprint',
  'footer.privacy': 'Privacy',
  'footer.accessibility': 'Accessibility',
  'footer.copy': '© 2026 C.A.R.E. · non-profit neighbourhood help',
  'page.contact': 'Contact',
  'page.imprint': 'Imprint',
  'page.privacy': 'Privacy',
  'page.accessibility': 'Accessibility statement',

  'common.toStart': 'Go to the home page',

  'status.confirmed': 'Confirmed',
  'status.open': 'Waiting for a volunteer',
  'status.urgent': 'Urgent',
  'status.done': 'Done',
  'visit.time': '{start} – {end}',
  'visit.nobody': 'No one has accepted yet',
  'visit.comes': '{name} is coming',

  'relation.mother': 'mother',
  'relation.father': 'father',
  'relation.partner': 'partner',
  'relation.grandparent': 'grandmother or grandfather',
  'relation.neighbour': 'neighbour',
  'relation.other': 'other relationship',

  'start.title': 'Home',
  'start.greeting': 'Hello, {name}',
  'start.today': 'Today is {date}. You are caring for: {person}.',
  'start.request': 'Request help',
  'start.myRequests': 'My requests',
  'requests.title': 'My requests',
  'requests.intro': 'Here you can see all requests and who is coming to visit.',
  'requests.waiting': 'Waiting for a volunteer',
  'requests.confirmed': 'Confirmed',
  'requests.past': 'Past visits',
  'requests.empty': 'No requests.',
  'common.created': 'Created on {date}',
  'common.updated': 'Last changed on {date}',
  'start.next': 'Next visits for {person}',
  'start.allDates': 'All dates in the calendar',
  'start.editPerson': 'Edit profile of {person}',
  'start.overview': 'Overview',
  'start.newMessage': 'New message',
  'start.toMessages': 'Go to messages',
  'start.emergency': 'In an emergency',
  'start.emergencyText': 'Ambulance 144 · Doctor on call 141. The “What to do if …” guide is shown during every visit.',

  'faq.title': 'Frequently asked questions',
  'faq.intro': 'Here you will find answers to the most important questions about C.A.R.E.',
  'faq.reviewed': 'Last reviewed on {date}',
  'faq.reviewedBy': 'Professionally reviewed by {name}, {role}',
  'faq.search': 'Search the questions',
  'faq.searchHint': 'e.g. “cost” or “address”',
  'faq.topics': 'Topics',
  'faq.all': 'All',
  'faq.results': '{count} questions found',
  'faq.result1': '1 question found',
  'faq.none': 'No matching question found. Feel free to write to us using the contact form.',
  'faq.more': 'Your question is not here?',
  'faq.moreText': 'Write to us using the contact form. We will reply by e-mail, usually within 2 working days.',
  'faq.write': 'Go to the contact form',

  'page.notFound': 'Page not found',
  'notFound.text': 'Sorry, this page does not exist. Maybe the address has changed.',
};
