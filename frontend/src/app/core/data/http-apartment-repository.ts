import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Apartment,
  ApartmentFilter,
  ApartmentSummary,
  CITY_IDS,
  CityId,
  CitySummary,
  Page,
} from '../models/apartment.model';
import { ApartmentRepository } from './apartment-repository';
import { getOrComplete, getOrNotFound } from './http-read';

export const LIST_PAGE_SIZE = 12;

const FILTER_KEYS = [
  'city',
  'district',
  'type',
  'ownership',
  'status',
  'minPrice',
  'maxPrice',
  'bedrooms',
  'project',
  'sort',
] as const satisfies readonly (keyof ApartmentFilter)[];

@Injectable()
export class HttpApartmentRepository extends ApartmentRepository {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api`;
  private readonly cityIds = new Set<string>(CITY_IDS);

  /** City counts change rarely; one request per page load is enough. */
  private readonly cities$ = this.get<CitySummary[]>('/cities').pipe(shareReplay(1));

  search(filter: ApartmentFilter, page: number, limit = LIST_PAGE_SIZE): Observable<Page<ApartmentSummary>> {
    let params = new HttpParams().set('page', page).set('limit', limit);
    for (const key of FILTER_KEYS) {
      const value = filter[key];
      if (value !== undefined) params = params.set(key, value);
    }
    return this.get<Page<ApartmentSummary>>('/apartments', params);
  }

  getFeatured(limit: number): Observable<ApartmentSummary[]> {
    return this.get<ApartmentSummary[]>('/apartments/featured', new HttpParams().set('limit', limit));
  }

  getBySlug(slug: string): Observable<Apartment | undefined> {
    return getOrNotFound<Apartment>(
      this.http,
      `${this.baseUrl}/apartments/${encodeURIComponent(slug)}`,
    );
  }

  getCitySummaries(): Observable<CitySummary[]> {
    return this.cities$;
  }

  isCityId(value: unknown): value is CityId {
    return typeof value === 'string' && this.cityIds.has(value);
  }

  private get<T>(path: string, params?: HttpParams): Observable<T> {
    return getOrComplete<T>(this.http, `${this.baseUrl}${path}`, params);
  }
}
