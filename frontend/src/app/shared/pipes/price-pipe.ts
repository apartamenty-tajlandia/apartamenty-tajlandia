import { formatCurrency } from '@angular/common';
import { LOCALE_ID, Pipe, PipeTransform, inject } from '@angular/core';
import { SITE_CONFIG } from '../../core/config/site.config';

/** All listing prices are stored and shown in one currency (`SITE_CONFIG.currency`). */
@Pipe({ name: 'price', standalone: false })
export class PricePipe implements PipeTransform {
  private readonly localeId = inject(LOCALE_ID);

  transform(value: number | null | undefined): string {
    return value == null
      ? ''
      : formatCurrency(value, this.localeId, '$', SITE_CONFIG.currency, '1.0-0');
  }
}
