export type AppLocale = 'pl' | 'en';

export type LocalizedText = Record<AppLocale, string>;

export type CityId = 'phuket' | 'krabi' | 'koh-samui' | 'bangkok' | 'chiang-mai';

export type AmenityId =
  | 'private-pool'
  | 'shared-pool'
  | 'sea-view'
  | 'air-conditioning'
  | 'wifi'
  | 'kitchen'
  | 'parking'
  | 'washer'
  | 'cleaning'
  | 'gym'
  | 'garden'
  | 'workspace';

/** Half-open range of ISO dates (`yyyy-mm-dd`): `to` is the check-out day and stays free. */
export interface DateRange {
  from: string;
  to: string;
}

export interface City {
  id: CityId;
  name: string;
  tagline: LocalizedText;
  image: string;
}

export interface CitySummary extends City {
  apartmentCount: number;
}

export interface Apartment {
  id: string;
  slug: string;
  title: string;
  city: CityId;
  cityName: string;
  district: string;
  headline: LocalizedText;
  description: LocalizedText[];
  maxGuests: number;
  bedrooms: number;
  bathrooms: number;
  areaM2: number;
  pricePerNight: number;
  cleaningFee: number;
  rating: number;
  reviewsCount: number;
  featured: boolean;
  images: string[];
  amenities: AmenityId[];
  location: { lat: number; lng: number };
  booked: DateRange[];
}

export type ApartmentSort = 'recommended' | 'price-asc' | 'price-desc' | 'rating';

export interface ApartmentFilter {
  city?: CityId;
  guests?: number;
  maxPrice?: number;
  checkIn?: string;
  checkOut?: string;
  sort?: ApartmentSort;
}

export interface PriceBounds {
  min: number;
  max: number;
}
