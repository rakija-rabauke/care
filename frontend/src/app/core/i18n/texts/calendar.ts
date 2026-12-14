export const CALENDAR_DE = {
  'page.calendar': 'Kalender',
  'calendar.for': 'Termine für: {person}',
  'calendar.view': 'Ansicht',
  'calendar.list': 'Liste',
  'calendar.month': 'Monat',
  'calendar.prev': 'Vorheriger Monat',
  'calendar.next': 'Nächster Monat',
  'calendar.today': 'Heute',
  'calendar.empty': 'In diesem Monat sind keine Besuche geplant.',
  'calendar.emptyFor': 'In diesem Monat sind keine Besuche für {person} geplant.',
  'calendar.filter': 'Termine anzeigen für',
  'calendar.filterAll': 'Alle',
} as const;

export const CALENDAR_EN: Record<keyof typeof CALENDAR_DE, string> = {
  'page.calendar': 'Calendar',
  'calendar.for': 'Dates for: {person}',
  'calendar.view': 'View',
  'calendar.list': 'List',
  'calendar.month': 'Month',
  'calendar.prev': 'Previous month',
  'calendar.next': 'Next month',
  'calendar.today': 'Today',
  'calendar.empty': 'No visits are planned this month.',
  'calendar.emptyFor': 'No visits are planned for {person} this month.',
  'calendar.filter': 'Show dates for',
  'calendar.filterAll': 'Everyone',
};
