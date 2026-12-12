import { DOCUMENT, Injectable, Pipe, PipeTransform, effect, inject, signal } from '@angular/core';
import { DE, EN, TranslationKey } from './translations';

export type Lang = 'de' | 'en';
const STORAGE_KEY = 'care-lang';

@Injectable({ providedIn: 'root' })
export class I18n {
  private readonly document = inject(DOCUMENT);
  readonly lang = signal<Lang>(this.readStoredLang());

  constructor() {
    effect(() => {
      const lang = this.lang();
      this.document.documentElement.lang = lang;
      try {
        localStorage.setItem(STORAGE_KEY, lang);
      } catch {
        // Storage not available (e.g. private mode)
      }
    });
  }

  t(key: TranslationKey, params?: Record<string, string | number>): string {
    const dict = this.lang() === 'en' ? EN : DE;
    let text: string = dict[key] ?? DE[key] ?? key;
    if (params) {
      for (const [name, value] of Object.entries(params)) {
        text = text.replaceAll(`{${name}}`, String(value));
      }
    }
    return text;
  }

  locale(): string {
    return this.lang() === 'en' ? 'en-GB' : 'de-AT';
  }

  private readStoredLang(): Lang {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'de';
    } catch {
      return 'de';
    }
  }
}

@Pipe({ name: 't', pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly i18n = inject(I18n);

  transform(key: TranslationKey | (string & {}), params?: Record<string, string | number>): string {
    return this.i18n.t(key as TranslationKey, params);
  }
}
