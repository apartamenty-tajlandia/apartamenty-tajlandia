import { Params } from '@angular/router';
import {
  APARTMENT_SORTS,
  ApartmentFilter,
  CityId,
  LISTING_AREAS,
  LISTING_STATUSES,
  OWNERSHIP_TYPES,
  PROPERTY_TYPES,
} from '../models/apartment.model';

/** Polish query-param names keep shared links readable: /apartamenty?miasto=krabi&typ=villa */
const PARAM = {
  city: 'miasto',
  type: 'typ',
  ownership: 'wlasnosc',
  status: 'status',
  minPrice: 'cena-od',
  maxPrice: 'cena-do',
  bedrooms: 'sypialnie',
  sort: 'sort',
} as const;

export function toListQueryParams(filter: ApartmentFilter): Params {
  return {
    [PARAM.city]: filter.district ?? filter.city ?? null,
    [PARAM.type]: filter.type ?? null,
    [PARAM.ownership]: filter.ownership ?? null,
    [PARAM.status]: filter.status ?? null,
    [PARAM.minPrice]: filter.minPrice ?? null,
    [PARAM.maxPrice]: filter.maxPrice ?? null,
    [PARAM.bedrooms]: filter.bedrooms ?? null,
    [PARAM.sort]: filter.sort && filter.sort !== 'recommended' ? filter.sort : null,
  };
}

export function fromListQueryParams(
  params: Params,
  isCityId: (value: unknown) => value is CityId,
): ApartmentFilter {
  const minPrice = positiveInt(params[PARAM.minPrice]);
  const maxPrice = positiveInt(params[PARAM.maxPrice]);
  const bedrooms = positiveInt(params[PARAM.bedrooms]);
  const place = params[PARAM.city];
  return {
    city: isCityId(place) ? place : undefined,
    district: oneOf(LISTING_AREAS, place),
    type: oneOf(PROPERTY_TYPES, params[PARAM.type]),
    ownership: oneOf(OWNERSHIP_TYPES, params[PARAM.ownership]),
    status: oneOf(LISTING_STATUSES, params[PARAM.status]),
    minPrice,
    maxPrice: maxPrice && (!minPrice || maxPrice >= minPrice) ? maxPrice : undefined,
    bedrooms: bedrooms && bedrooms <= 10 ? bedrooms : undefined,
    sort: oneOf(APARTMENT_SORTS, params[PARAM.sort]) ?? 'recommended',
  };
}

function positiveInt(value: unknown): number | undefined {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : undefined;
}

function oneOf<T extends string>(allowed: readonly T[], value: unknown): T | undefined {
  return allowed.includes(value as T) ? (value as T) : undefined;
}
