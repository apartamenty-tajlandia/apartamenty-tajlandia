import { Params } from '@angular/router';
import { ApartmentFilter, ApartmentSort, CityId } from '../models/apartment.model';
import { isIsoDate } from './date.utils';

/** Polish query-param names keep shared links readable: /apartamenty?miasto=krabi&goscie=2 */
const PARAM = {
  city: 'miasto',
  guests: 'goscie',
  maxPrice: 'cena',
  checkIn: 'od',
  checkOut: 'do',
  sort: 'sort',
} as const;

const SORTS: readonly ApartmentSort[] = ['recommended', 'price-asc', 'price-desc', 'rating'];

export function toListQueryParams(filter: ApartmentFilter): Params {
  return {
    [PARAM.city]: filter.city ?? null,
    [PARAM.guests]: filter.guests && filter.guests > 1 ? filter.guests : null,
    [PARAM.maxPrice]: filter.maxPrice ?? null,
    [PARAM.checkIn]: filter.checkIn ?? null,
    [PARAM.checkOut]: filter.checkOut ?? null,
    [PARAM.sort]: filter.sort && filter.sort !== 'recommended' ? filter.sort : null,
  };
}

export function fromListQueryParams(
  params: Params,
  isCityId: (value: unknown) => value is CityId,
): ApartmentFilter {
  const guests = Number(params[PARAM.guests]);
  const maxPrice = Number(params[PARAM.maxPrice]);
  const checkIn = params[PARAM.checkIn];
  const checkOut = params[PARAM.checkOut];
  const sort = params[PARAM.sort];
  return {
    city: isCityId(params[PARAM.city]) ? params[PARAM.city] : undefined,
    guests: Number.isInteger(guests) && guests > 0 && guests <= 20 ? guests : undefined,
    maxPrice: Number.isFinite(maxPrice) && maxPrice > 0 ? maxPrice : undefined,
    checkIn: isIsoDate(checkIn) ? checkIn : undefined,
    checkOut:
      isIsoDate(checkOut) && isIsoDate(checkIn) && checkOut > checkIn ? checkOut : undefined,
    sort: SORTS.includes(sort) ? sort : 'recommended',
  };
}

/** Dates and guests travel from the list to the detail page so the inquiry form is prefilled. */
export function toStayQueryParams(filter: ApartmentFilter): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  if (filter.checkIn && filter.checkOut) {
    params[PARAM.checkIn] = filter.checkIn;
    params[PARAM.checkOut] = filter.checkOut;
  }
  if (filter.guests) {
    params[PARAM.guests] = filter.guests;
  }
  return params;
}
