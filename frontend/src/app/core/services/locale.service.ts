import { DOCUMENT } from '@angular/common';
import { Injectable, LOCALE_ID, inject } from '@angular/core';
import { APP_LOCALES, AppLocale, LocalizedText } from '../models/apartment.model';
import { SITE_CONFIG } from '../config/site.config';

@Injectable({ providedIn: 'root' })
export class LocaleService {
  private readonly document = inject(DOCUMENT);
  readonly current: AppLocale = toAppLocale(inject(LOCALE_ID));
  readonly supported = SITE_CONFIG.supportedLocales;

  /** Missing translations fall back to English, then Polish. */
  translate(text: LocalizedText): string {
    return text[this.current] || text.en || text.pl;
  }

  /**
   * Each locale is a separate build served under `/pl/`, `/en/`, ..., so switching
   * language is a full navigation to the other build.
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

function toAppLocale(localeId: string): AppLocale {
  return APP_LOCALES.find((locale) => localeId.toLowerCase().startsWith(locale)) ?? 'pl';
}
