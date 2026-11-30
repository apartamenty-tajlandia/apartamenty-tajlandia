import { Observable } from 'rxjs';
import {
  Apartment,
  ApartmentFilter,
  CityId,
  CitySummary,
  PriceBounds,
} from '../models/apartment.model';

/**
 * Data access contract used by every page. Swap the provider in `CoreModule`
 * (e.g. for a Supabase implementation) without touching components.
 * Implementations must filter, sort and aggregate on the server side.
 */
export abstract class ApartmentRepository {
  abstract search(filter: ApartmentFilter): Observable<Apartment[]>;
  abstract getFeatured(limit: number): Observable<Apartment[]>;
  abstract getBySlug(slug: string): Observable<Apartment | undefined>;
  abstract getCitySummaries(): Observable<CitySummary[]>;
  abstract getPriceBounds(): Observable<PriceBounds>;
  abstract isCityId(value: unknown): value is CityId;
}
