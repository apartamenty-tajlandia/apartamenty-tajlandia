import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { EMPTY, Observable, catchError, of, shareReplay } from 'rxjs';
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
import { withRequestDialog } from '../services/request-dialog.service';
import { ApartmentRepository } from './apartment-repository';

export const LIST_PAGE_SIZE = 12;

const FILTER_KEYS = [
  'city',
  'type',
  'ownership',
  'status',
  'minPrice',
  'maxPrice',
  'bedrooms',
  'project',
  'sort',
] as const satisfies readonly (keyof ApartmentFilter)[];

/**
 * Errors are reported by the shared request dialog; streams then complete without a value
 * so components keep their initial state instead of crashing.
 */
@Injectable()
export class HttpApartmentRepository extends ApartmentRepository {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api`;
  private readonly cityIds = new Set<string>(CITY_IDS);

  /** City counts change rarely; one request per page load is enough. */
  private readonly cities$ = this.get<CitySummary[]>('/cities').pipe(shareReplay(1));

  search(filter: ApartmentFilter, page: number): Observable<Page<ApartmentSummary>> {
    let params = new HttpParams().set('page', page).set('limit', LIST_PAGE_SIZE);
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
    return this.http
      .get<Apartment>(
        `${this.baseUrl}/apartments/${encodeURIComponent(slug)}`,
        withRequestDialog({ expectedStatuses: [404] }),
      )
      .pipe(
        catchError((error: unknown) =>
          error instanceof HttpErrorResponse && error.status === 404 ? of(undefined) : EMPTY,
        ),
      );
  }

  getCitySummaries(): Observable<CitySummary[]> {
    return this.cities$;
  }

  isCityId(value: unknown): value is CityId {
    return typeof value === 'string' && this.cityIds.has(value);
  }

  private get<T>(path: string, params?: HttpParams): Observable<T> {
    return this.http.get<T>(`${this.baseUrl}${path}`, { params }).pipe(catchError(() => EMPTY));
  }
}
