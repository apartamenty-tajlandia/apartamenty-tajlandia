import { Pipe, PipeTransform, inject } from '@angular/core';
import { LocalizedText } from '../../core/models/apartment.model';
import { LocaleService } from '../../core/services/locale.service';

/** Picks the current-locale variant of content that comes from data (not from templates). */
@Pipe({ name: 'loc', standalone: false })
export class LocalizePipe implements PipeTransform {
  private readonly locale = inject(LocaleService);

  transform(value: LocalizedText | null | undefined): string {
    return value ? this.locale.translate(value) : '';
  }
}
