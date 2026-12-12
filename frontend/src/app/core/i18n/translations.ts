// Generated based on Figma Mock-Up
// All UI texts in plain language. German is the main language, English the optional extension.
// Always add new texts in BOTH languages.

export const DE = {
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

  'common.toStart': 'Zur Startseite',

  'page.notFound': 'Seite nicht gefunden',
  'notFound.text': 'Diese Seite gibt es leider nicht. Vielleicht hat sich die Adresse geändert.',
} as const;

export type TranslationKey = keyof typeof DE;

/** The type makes the compiler report every text that is missing in English. */
export const EN: Record<TranslationKey, string> = {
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

  'common.toStart': 'Go to the home page',

  'page.notFound': 'Page not found',
  'notFound.text': 'Sorry, this page does not exist. Maybe the address has changed.',
};
