import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, map, switchMap } from 'rxjs';
import { ApartmentRepository } from '../../../core/data/apartment-repository';
import { SORT_LABELS, STATUS_LABELS } from '../../../core/i18n/listing-labels';
import {
  APARTMENT_SORTS,
  ApartmentFilter,
  LISTING_AREAS,
  LISTING_STATUSES,
  ListingArea,
  PRICE_STEPS,
} from '../../../core/models/apartment.model';
import {
  fromListQueryParams,
  toListQueryParams,
} from '../../../core/utils/apartment-query-params';
import { accumulatePages } from '../../../core/utils/load-more';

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

  protected readonly areas = LISTING_AREAS;
  protected readonly statuses = LISTING_STATUSES;
  protected readonly sorts = APARTMENT_SORTS;
  protected readonly priceSteps = PRICE_STEPS;
  protected readonly bedroomOptions = [1, 2, 3, 4];
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly sortLabels = SORT_LABELS;

  private readonly filter$ = this.route.queryParams.pipe(
    map((params) => fromListQueryParams(params, (value) => this.repository.isCityId(value))),
  );

  protected readonly filter = toSignal(this.filter$, {
    initialValue: { sort: 'recommended' } as ApartmentFilter,
  });

  private readonly loadMore$ = new Subject<void>();
  protected readonly loadingMore = signal(false);

  /** A new filter restarts from page 1. */
  protected readonly results = toSignal(
    this.filter$.pipe(
      switchMap((filter) =>
        accumulatePages(
          (page) => this.repository.search(filter, page),
          this.loadMore$,
          this.loadingMore,
        ),
      ),
    ),
  );
  protected readonly hasMore = computed(() => {
    const results = this.results();
    return Boolean(results && results.items.length < results.total);
  });
  protected readonly hasActiveFilters = computed(() => {
    const { sort: _sort, ...filters } = this.filter();
    return Object.values(filters).some((value) => value !== undefined);
  });

  /** Toggles a chip filter: clicking the active value clears it. */
  protected toggle<K extends 'status' | 'bedrooms'>(key: K, value: ApartmentFilter[K]): void {
    this.update({ [key]: this.filter()[key] === value ? undefined : value });
  }

  /** A place chip replaces the previous one and drops a city left in the address. */
  protected toggleArea(area: ListingArea): void {
    this.update({ district: this.filter().district === area ? undefined : area, city: undefined });
  }

  protected setPrice(key: 'minPrice' | 'maxPrice', value: string): void {
    this.update({ [key]: Number(value) || undefined });
  }

  protected setSort(value: string): void {
    this.update({ sort: APARTMENT_SORTS.find((sort) => sort === value) ?? 'recommended' });
  }

  protected showMore(): void {
    this.loadMore$.next();
  }

  protected reset(): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
  }

  private update(change: Partial<ApartmentFilter>): void {
    const next = { ...this.filter(), ...change };
    if (next.minPrice && next.maxPrice && next.maxPrice < next.minPrice) {
      next[change.minPrice !== undefined ? 'maxPrice' : 'minPrice'] = undefined;
    }
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: toListQueryParams(next),
      replaceUrl: true,
    });
  }
}
