import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import {
  Apartment,
  ApartmentFilter,
  CityId,
  CitySummary,
  PriceBounds,
} from '../models/apartment.model';
import { isRangeAvailable } from '../utils/date.utils';
import { ApartmentRepository } from './apartment-repository';
import { SAMPLE_APARTMENTS, SAMPLE_CITIES } from './sample-data';

@Injectable()
export class StaticApartmentRepository extends ApartmentRepository {
  private readonly apartments = SAMPLE_APARTMENTS;
  private readonly cityIds = new Set<string>(SAMPLE_CITIES.map((city) => city.id));

  search(filter: ApartmentFilter): Observable<Apartment[]> {
    const { city, guests, maxPrice, checkIn, checkOut } = filter;
    const results = this.apartments.filter(
      (apartment) =>
        (!city || apartment.city === city) &&
        (!guests || apartment.maxGuests >= guests) &&
        (!maxPrice || apartment.pricePerNight <= maxPrice) &&
        (!checkIn ||
          !checkOut ||
          isRangeAvailable({ from: checkIn, to: checkOut }, apartment.booked)),
    );
    return of(this.sort(results, filter.sort));
  }

  getFeatured(limit: number): Observable<Apartment[]> {
    return of(this.apartments.filter((apartment) => apartment.featured).slice(0, limit));
  }

  getBySlug(slug: string): Observable<Apartment | undefined> {
    return of(this.apartments.find((apartment) => apartment.slug === slug));
  }

  getCitySummaries(): Observable<CitySummary[]> {
    const counts = new Map<CityId, number>();
    for (const apartment of this.apartments) {
      counts.set(apartment.city, (counts.get(apartment.city) ?? 0) + 1);
    }
    return of(SAMPLE_CITIES.map((city) => ({ ...city, apartmentCount: counts.get(city.id) ?? 0 })));
  }

  getPriceBounds(): Observable<PriceBounds> {
    const prices = this.apartments.map((apartment) => apartment.pricePerNight);
    return of({ min: Math.min(...prices), max: Math.max(...prices) });
  }

  isCityId(value: unknown): value is CityId {
    return typeof value === 'string' && this.cityIds.has(value);
  }

  private sort(apartments: Apartment[], sort: ApartmentFilter['sort']): Apartment[] {
    switch (sort) {
      case 'price-asc':
        return [...apartments].sort((a, b) => a.pricePerNight - b.pricePerNight);
      case 'price-desc':
        return [...apartments].sort((a, b) => b.pricePerNight - a.pricePerNight);
      case 'rating':
        return [...apartments].sort(
          (a, b) => b.rating - a.rating || b.reviewsCount - a.reviewsCount,
        );
      default:
        return apartments;
    }
  }
}
