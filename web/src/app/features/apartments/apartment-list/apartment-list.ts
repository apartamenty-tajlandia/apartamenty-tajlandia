import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map, switchMap } from 'rxjs';
import { ApartmentRepository } from '../../../core/data/apartment-repository';
import { ApartmentFilter, ApartmentSort, CityId } from '../../../core/models/apartment.model';
import {
  fromListQueryParams,
  toListQueryParams,
  toStayQueryParams,
} from '../../../core/utils/apartment-query-params';

@Component({
  selector: 'app-apartment-list',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './apartment-list.html',
})
export class ApartmentListComponent {
  private readonly repository = inject(ApartmentRepository);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private readonly filter$ = this.route.queryParams.pipe(
    map((params) => fromListQueryParams(params, (value) => this.repository.isCityId(value))),
  );

  protected readonly filter = toSignal(this.filter$, {
    initialValue: { sort: 'recommended' } as ApartmentFilter,
  });
  protected readonly results = toSignal(
    this.filter$.pipe(switchMap((filter) => this.repository.search(filter))),
  );
  protected readonly cities = toSignal(this.repository.getCitySummaries(), { initialValue: [] });
  protected readonly priceBounds = toSignal(this.repository.getPriceBounds(), {
    initialValue: { min: 0, max: 1000 },
  });

  protected readonly priceStep = 10;
  protected readonly sliderMax = computed(() => Math.ceil(this.priceBounds().max / 100) * 100);
  protected readonly draftPrice = signal<number | null>(null);
  protected readonly shownPrice = computed(
    () => this.draftPrice() ?? this.filter().maxPrice ?? this.sliderMax(),
  );
  protected readonly stayParams = computed(() => toStayQueryParams(this.filter()));
  protected readonly hasActiveFilters = computed(() => {
    const { city, guests, maxPrice, checkIn } = this.filter();
    return Boolean(city || (guests && guests > 1) || maxPrice || checkIn);
  });

  protected readonly sortOptions: { value: ApartmentSort; label: string }[] = [
    { value: 'recommended', label: $localize`:@@list.sortRecommended:Polecane` },
    { value: 'price-asc', label: $localize`:@@list.sortPriceAsc:Cena: od najniższej` },
    { value: 'price-desc', label: $localize`:@@list.sortPriceDesc:Cena: od najwyższej` },
    { value: 'rating', label: $localize`:@@list.sortRating:Najlepiej oceniane` },
  ];

  protected setCity(city: CityId | undefined): void {
    this.update({ city });
  }

  protected changeGuests(delta: number): void {
    const next = Math.min(20, Math.max(1, (this.filter().guests ?? 1) + delta));
    this.update({ guests: next });
  }

  protected previewPrice(value: string): void {
    this.draftPrice.set(Number(value));
  }

  /** Commits on `change` (slider released) so a remote data source is not queried on every pixel. */
  protected commitPrice(value: string): void {
    const price = Number(value);
    this.draftPrice.set(null);
    this.update({ maxPrice: price >= this.sliderMax() ? undefined : price });
  }

  protected setSort(sort: string): void {
    this.update({ sort: sort as ApartmentSort });
  }

  protected clearDates(): void {
    this.update({ checkIn: undefined, checkOut: undefined });
  }

  protected reset(): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
  }

  private update(change: Partial<ApartmentFilter>): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: toListQueryParams({ ...this.filter(), ...change }),
      replaceUrl: true,
    });
  }
}
