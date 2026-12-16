import type { DayPart, Weekday } from './mock-data';

export const toDate = (iso: string): Date => new Date(`${iso}T12:00:00`);

export const toIso = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const dateLong = (iso: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(toDate(iso));

export const monthYear = (date: Date, locale: string): string =>
  new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(date);

export const dateTime = (isoDateTime: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(isoDateTime));

export const dateShort = (iso: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, { weekday: 'short', day: '2-digit', month: '2-digit' }).format(toDate(iso));

export const weekdayShort = (iso: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(toDate(iso)).replace('.', '').slice(0, 2);

const WEEKDAYS: Weekday[] = ['su', 'mo', 'tu', 'we', 'th', 'fr', 'sa'];
export const weekdayOf = (iso: string): Weekday => WEEKDAYS[toDate(iso).getDay()];

export const dayPartOf = (time: string): DayPart => (time < '12:00' ? 'morning' : time < '17:00' ? 'afternoon' : 'evening');

export const nameList = (names: string[], locale: string): string =>
  new Intl.ListFormat(locale, { type: 'conjunction' }).format(names);

export const normalizeTime = (value: string): string => {
  const text = value.trim().replace(/\s*(uhr|h)$/i, '');
  const match = /^(\d{1,2})(?:[:.,\s]?(\d{2}))?$/.exec(text) ?? /^(\d)(\d{2})$/.exec(text);
  if (!match) return value.trim();
  const hours = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  if (hours > 23 || minutes > 59) return value.trim();
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};

export const isTime = (value: string): boolean => /^([01]\d|2[0-3]):[0-5]\d$/.test(normalizeTime(value));

/** Time of a chat message: only the time today, otherwise with the date */
export const messageTime = (isoInstant: string, locale: string): string => {
  const date = new Date(isoInstant);
  const sameDay = toIso(date) === toIso(new Date());
  return new Intl.DateTimeFormat(locale, {
    ...(sameDay ? {} : { day: '2-digit', month: '2-digit' }),
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

export const initials = (fullName: string): string => {
  const names = fullName.split(/\s+/).filter(Boolean);
  return [names[0], names.length > 1 ? names.at(-1) : '']
    .map((n) => n?.charAt(0) ?? '')
    .join('')
    .toUpperCase();
};
