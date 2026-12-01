import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { LOCALE_NAMES } from '../../../core/config/site.config';
import { APP_LOCALES, AppLocale } from '../../../core/models/apartment.model';

/** The site falls back to English for the other languages. */
export const REQUIRED_LOCALES: readonly AppLocale[] = ['pl', 'en'];

/** Language switcher above the translated fields of admin forms. */
@Component({
  selector: 'app-admin-locale-tabs',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-locale-tabs.html',
})
export class AdminLocaleTabsComponent {
  readonly active = model.required<AppLocale>();
  /** Languages with validation errors, highlighted after a save attempt. */
  readonly invalid = input<readonly AppLocale[]>([]);

  protected readonly locales = APP_LOCALES;
  protected readonly localeNames = LOCALE_NAMES;
  protected readonly requiredLocales = REQUIRED_LOCALES;
}
