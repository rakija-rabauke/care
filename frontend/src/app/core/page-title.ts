import { Injectable, effect, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { I18n } from './i18n/i18n';
import { TranslationKey } from './i18n/translations';


@Injectable({ providedIn: 'root' })
export class PageTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly i18n = inject(I18n);
  private readonly currentKey = signal<TranslationKey | null>(null);

  constructor() {
    super();
    effect(() => {
      const key = this.currentKey();
      const name = this.i18n.t('app.name');
      this.title.setTitle(key ? `${this.i18n.t(key)} – ${name}` : name);
    });
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.currentKey.set((this.buildTitle(snapshot) as TranslationKey | undefined) ?? null);
  }
}
