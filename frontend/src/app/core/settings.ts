import { DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';

export type FontSize = 'small' | 'normal' | 'large' | 'xlarge';

export interface Notifications {
  emailReminder: boolean;
  smsReminder: boolean;
  emailMessages: boolean;
}

interface StoredSettings {
  fontSize: FontSize;
  highContrast: boolean;
  notifications: Notifications;
}

const KEY = 'care-settings';
const ROOT_FONT_SIZE: Record<FontSize, string> = { small: '87.5%', normal: '100%', large: '112.5%', xlarge: '125%' };
const DEFAULTS: StoredSettings = {
  fontSize: 'normal',
  highContrast: false,
  notifications: { emailReminder: true, smsReminder: true, emailMessages: false },
};

@Injectable({ providedIn: 'root' })
export class Settings {
  private readonly document = inject(DOCUMENT);
  private readonly stored = this.read();

  readonly fontSize = signal<FontSize>(this.stored.fontSize);
  readonly highContrast = signal(this.stored.highContrast);
  readonly notifications = signal<Notifications>(this.stored.notifications);

  constructor() {
    effect(() => {
      const root = this.document.documentElement;
      root.style.fontSize = ROOT_FONT_SIZE[this.fontSize()];
      if (this.highContrast()) root.dataset['contrast'] = 'high';
      else delete root.dataset['contrast'];
      this.write({
        fontSize: this.fontSize(),
        highContrast: this.highContrast(),
        notifications: this.notifications(),
      });
    });
  }

  private read(): StoredSettings {
    try {
      return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
    } catch {
      return DEFAULTS;
    }
  }

  private write(value: StoredSettings): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(value));
    } catch {
      // storage not available – settings only apply to this session
    }
  }
}
