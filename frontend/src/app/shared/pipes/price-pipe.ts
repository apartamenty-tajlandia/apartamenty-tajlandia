import { formatCurrency } from '@angular/common';
import { LOCALE_ID, Pipe, PipeTransform, inject } from '@angular/core';
import { SITE_CONFIG } from '../../core/config/site.config';

const SYMBOLS: Record<string, string> = { USD: '$', THB: 'THB' };

/** Listing prices are in `SITE_CONFIG.currency`; some listings also carry the THB price list price. */
@Pipe({ name: 'price', standalone: false })
export class PricePipe implements PipeTransform {
  private readonly localeId = inject(LOCALE_ID);

  transform(value: number | null | undefined, currency: string = SITE_CONFIG.currency): string {
    return value == null
      ? ''
      : formatCurrency(value, this.localeId, SYMBOLS[currency] ?? currency, currency, '1.0-0');
  }
}
