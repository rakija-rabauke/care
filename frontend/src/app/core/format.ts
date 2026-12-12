export const toDate = (iso: string): Date => new Date(`${iso}T12:00:00`);

export const dateLong = (iso: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(toDate(iso));

export const weekdayShort = (iso: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(toDate(iso)).replace('.', '').slice(0, 2);
