import { Observable } from 'rxjs';
import {
  Apartment,
  ApartmentFilter,
  ApartmentSummary,
  CityId,
  CitySummary,
  Page,
} from '../models/apartment.model';

/**
 * Data access contract used by every page. Swap the provider in `CoreModule`
 * without touching components. Implementations must filter, sort, paginate
 * and aggregate on the server side.
 */
export abstract class ApartmentRepository {
  abstract search(filter: ApartmentFilter, page: number, limit?: number): Observable<Page<ApartmentSummary>>;
  abstract getFeatured(limit: number): Observable<ApartmentSummary[]>;
  /** Emits `undefined` when no published listing has this slug. */
  abstract getBySlug(slug: string): Observable<Apartment | undefined>;
  abstract getCitySummaries(): Observable<CitySummary[]>;
  abstract isCityId(value: unknown): value is CityId;
}
