import { DOCUMENT } from '@angular/common';
import { Injectable, LOCALE_ID, inject } from '@angular/core';
import { AppLocale, LocalizedText } from '../models/apartment.model';
import { SITE_CONFIG } from '../config/site.config';

@Injectable({ providedIn: 'root' })
export class LocaleService {
  private readonly document = inject(DOCUMENT);
  readonly current: AppLocale = inject(LOCALE_ID).startsWith('en') ? 'en' : 'pl';
  readonly supported = SITE_CONFIG.supportedLocales;

  translate(text: LocalizedText): string {
    return text[this.current] || text.pl;
  }

  /**
   * Each locale is a separate build served under `/pl/` and `/en/`,
   * so switching language is a full navigation to the other build.
   */
  urlFor(locale: AppLocale, path: string): string {
    return `/${locale}${path.startsWith('/') ? path : `/${path}`}`;
  }

  switchTo(locale: AppLocale, path: string): void {
    if (locale !== this.current) {
      this.document.location.href = this.urlFor(locale, path);
    }
  }
}
