import { FaqTopic } from '../../core/faqs';
import { Lang } from '../../core/i18n/i18n';

export const FAQ_REVIEW = {
  date: '2026-12-01',
  name: 'Barbara Lindner',
  role: {
    de: 'diplomierte Pflegefachkraft (DGKP) und Demenz-Fachberaterin',
    en: 'registered nurse and dementia care specialist',
  } satisfies Record<Lang, string>,
};

export const FAQ_TOPIC_KEYS: FaqTopic[] = ['relatives', 'safety', 'volunteers'];

export const FAQ_TOPICS: Record<Lang, Record<FaqTopic, string>> = {
  de: { relatives: 'Für Angehörige', safety: 'Sicherheit & Datenschutz', volunteers: 'Für Helfer:innen' },
  en: { relatives: 'For families', safety: 'Safety & privacy', volunteers: 'For volunteers' },
};
