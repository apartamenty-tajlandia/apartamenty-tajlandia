import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder } from '@angular/forms';
import { Router } from '@angular/router';
import { whatsappLink } from '../../core/config/site.config';
import { ApartmentRepository } from '../../core/data/apartment-repository';
import { HERO_IMAGE } from '../../core/data/sample-data';
import { todayIso } from '../../core/utils/date.utils';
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

  protected readonly heroImage = HERO_IMAGE;
  protected readonly whatsappUrl = whatsappLink();
  protected readonly today = todayIso();
  protected readonly guestOptions = [1, 2, 3, 4, 5, 6, 7, 8];

  protected readonly featured = toSignal(this.repository.getFeatured(4), { initialValue: [] });
  protected readonly cities = toSignal(this.repository.getCitySummaries(), { initialValue: [] });

  protected readonly search = inject(FormBuilder).nonNullable.group({
    city: [''],
    checkIn: [''],
    checkOut: [''],
    guests: [2],
  });

  protected submitSearch(): void {
    const { city, checkIn, checkOut, guests } = this.search.getRawValue();
    this.router.navigate(['/apartamenty'], {
      queryParams: toListQueryParams({
        city: this.repository.isCityId(city) ? city : undefined,
        checkIn: checkIn || undefined,
        checkOut: checkOut && checkOut > checkIn ? checkOut : undefined,
        guests,
      }),
    });
  }
}
