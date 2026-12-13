export const MESSAGES_DE = {
  'page.messages': 'Nachrichten',
  'nav.unread': 'ungelesen',
  'messages.send': 'Senden',
  'messages.list': 'Unterhaltungen',
  'messages.all': 'Alle Nachrichten ({count})',
  'messages.new': '{count} neu',
  'messages.about': 'Zum Besuch: {title}',
  'messages.history': 'Nachrichtenverlauf',
  'messages.you': 'Sie',
  'messages.yours': 'Ihre Nachricht',
  'messages.empty': 'Bitte schreiben Sie zuerst eine Nachricht.',
  'messages.choose': 'Wählen Sie links eine Unterhaltung aus.',
} as const;

export const MESSAGES_EN: Record<keyof typeof MESSAGES_DE, string> = {
  'page.messages': 'Messages',
  'nav.unread': 'unread',
  'messages.send': 'Send',
  'messages.list': 'Conversations',
  'messages.all': 'All messages ({count})',
  'messages.new': '{count} new',
  'messages.about': 'About the visit: {title}',
  'messages.history': 'Message history',
  'messages.you': 'You',
  'messages.yours': 'Your message',
  'messages.empty': 'Please write a message first.',
  'messages.choose': 'Choose a conversation on the left.',
};
