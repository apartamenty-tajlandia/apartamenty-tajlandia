import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder } from '@angular/forms';
import { Router } from '@angular/router';
import { SITE_CONFIG, whatsappLink } from '../../core/config/site.config';
import { ApartmentRepository } from '../../core/data/apartment-repository';
import { PROPERTY_TYPE_LABELS } from '../../core/i18n/listing-labels';
import { PRICE_STEPS, PROPERTY_TYPES } from '../../core/models/apartment.model';
import { toListQueryParams } from '../../core/utils/apartment-query-params';

@Component({
  selector: 'app-home',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.html',
})
export class HomeComponent {
  private readonly repository = inject(ApartmentRepository);
  private readonly router = inject(Router);

  protected readonly heroImage = SITE_CONFIG.heroImage;
  protected readonly whatsappUrl = whatsappLink();
  protected readonly propertyTypes = PROPERTY_TYPES;
  protected readonly typeLabels = PROPERTY_TYPE_LABELS;
  protected readonly priceSteps = PRICE_STEPS;

  protected readonly featured = toSignal(this.repository.getFeatured(4), { initialValue: [] });
  protected readonly cities = toSignal(this.repository.getCitySummaries(), { initialValue: [] });

  protected readonly search = inject(FormBuilder).nonNullable.group({
    city: [''],
    type: [''],
    maxPrice: [0],
  });

  protected submitSearch(): void {
    const { city, type, maxPrice } = this.search.getRawValue();
    this.router.navigate(['/apartamenty'], {
      queryParams: toListQueryParams({
        city: this.repository.isCityId(city) ? city : undefined,
        type: PROPERTY_TYPES.find((value) => value === type),
        maxPrice: Number(maxPrice) || undefined,
      }),
    });
  }
}
