import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, exhaustMap, finalize, map, startWith, switchMap } from 'rxjs';
import { ApartmentRepository } from '../../../core/data/apartment-repository';
import {
  OWNERSHIP_LABELS,
  PROPERTY_TYPE_LABELS,
  SORT_LABELS,
  STATUS_LABELS,
} from '../../../core/i18n/listing-labels';
import {
  APARTMENT_SORTS,
  ApartmentFilter,
  ApartmentSummary,
  LISTING_STATUSES,
  OWNERSHIP_TYPES,
  PRICE_STEPS,
  PROPERTY_TYPES,
} from '../../../core/models/apartment.model';
import {
  fromListQueryParams,
  toListQueryParams,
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

  protected readonly propertyTypes = PROPERTY_TYPES;
  protected readonly ownershipTypes = OWNERSHIP_TYPES;
  protected readonly statuses = LISTING_STATUSES;
  protected readonly sorts = APARTMENT_SORTS;
  protected readonly priceSteps = PRICE_STEPS;
  protected readonly bedroomOptions = [1, 2, 3, 4];
  protected readonly typeLabels = PROPERTY_TYPE_LABELS;
  protected readonly ownershipLabels = OWNERSHIP_LABELS;
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly sortLabels = SORT_LABELS;

  private readonly filter$ = this.route.queryParams.pipe(
    map((params) => fromListQueryParams(params, (value) => this.repository.isCityId(value))),
  );

  protected readonly filter = toSignal(this.filter$, {
    initialValue: { sort: 'recommended' } as ApartmentFilter,
  });
  protected readonly cities = toSignal(this.repository.getCitySummaries(), { initialValue: [] });

  private readonly loadMore$ = new Subject<void>();
  protected readonly loadingMore = signal(false);

  /** A new filter restarts from page 1; "show more" appends the next page, ignoring double clicks. */
  protected readonly results = toSignal(
    this.filter$.pipe(
      switchMap((filter) => {
        let loaded: { items: ApartmentSummary[]; total: number; page: number } | undefined;
        return this.loadMore$.pipe(
          startWith(undefined),
          exhaustMap(() => {
            this.loadingMore.set(Boolean(loaded));
            return this.repository
              .search(filter, (loaded?.page ?? 0) + 1)
              .pipe(finalize(() => this.loadingMore.set(false)));
          }),
          map((page) => {
            loaded = {
              items: [...(loaded?.items ?? []), ...page.items],
              total: page.total,
              page: page.page,
            };
            return loaded;
          }),
        );
      }),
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
  protected toggle<K extends 'city' | 'type' | 'status' | 'bedrooms'>(
    key: K,
    value: ApartmentFilter[K],
  ): void {
    this.update({ [key]: this.filter()[key] === value ? undefined : value });
  }

  protected setOwnership(value: string): void {
    this.update({ ownership: OWNERSHIP_TYPES.find((type) => type === value) });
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
