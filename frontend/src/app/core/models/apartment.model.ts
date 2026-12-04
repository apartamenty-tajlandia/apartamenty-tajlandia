export const APP_LOCALES = ['pl', 'en', 'ru', 'de', 'zh'] as const;

export type AppLocale = (typeof APP_LOCALES)[number];

/** Content entered in the admin panel; `pl` and `en` are required, other languages fall back to `en`. */
export type LocalizedText = Record<AppLocale, string>;

export const CITY_IDS = ['phuket', 'krabi', 'koh-samui', 'bangkok', 'chiang-mai'] as const;

export type CityId = (typeof CITY_IDS)[number];

export const PROPERTY_TYPES = ['condo', 'villa', 'house', 'land'] as const;

export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const OWNERSHIP_TYPES = ['foreign-freehold', 'leasehold', 'thai-company'] as const;

export type OwnershipType = (typeof OWNERSHIP_TYPES)[number];

export const LISTING_STATUSES = ['ready', 'off-plan'] as const;

export type ListingStatus = (typeof LISTING_STATUSES)[number];

export const AMENITY_IDS = [
  'private-pool',
  'shared-pool',
  'sea-view',
  'beach-access',
  'air-conditioning',
  'furnished',
  'kitchen',
  'parking',
  'security',
  'gym',
  'garden',
  'workspace',
] as const;

export type AmenityId = (typeof AMENITY_IDS)[number];

export interface City {
  id: CityId;
  name: string;
  tagline: LocalizedText;
  image: string;
}

export interface CitySummary extends City {
  apartmentCount: number;
}

/** A property for sale; prices are in USD. */
export interface Apartment {
  id: string;
  slug: string;
  title: string;
  city: CityId;
  cityName: string;
  district: string;
  propertyType: PropertyType;
  ownership: OwnershipType;
  status: ListingStatus;
  /** `yyyy-mm`, set only for off-plan listings. */
  completionDate: string | null;
  developer: string;
  project: string;
  floor: number | null;
  yearBuilt: number | null;
  headline: LocalizedText;
  description: LocalizedText[];
  bedrooms: number;
  bathrooms: number;
  areaM2: number;
  landAreaM2: number | null;
  price: number;
  /** Price from the developer's THB price list; missing on listings saved before it existed. */
  priceThb?: number | null;
  pricePerM2: number;
  guaranteedReturnPct: number | null;
  guaranteedReturnYears: number | null;
  projectedYieldPct: number | null;
  featured: boolean;
  images: string[];
  amenities: AmenityId[];
  location: { lat: number; lng: number };
}

/** List/card view: the API sends only these fields and the first photo. */
export type ApartmentSummary = Pick<
  Apartment,
  | 'id'
  | 'slug'
  | 'title'
  | 'city'
  | 'cityName'
  | 'district'
  | 'headline'
  | 'propertyType'
  | 'ownership'
  | 'status'
  | 'completionDate'
  | 'bedrooms'
  | 'bathrooms'
  | 'areaM2'
  | 'price'
  | 'priceThb'
  | 'pricePerM2'
  | 'projectedYieldPct'
  | 'guaranteedReturnPct'
  | 'featured'
  | 'images'
>;

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export const APARTMENT_SORTS = ['recommended', 'price-asc', 'price-desc', 'newest', 'yield'] as const;

export type ApartmentSort = (typeof APARTMENT_SORTS)[number];

/** Places that currently have apartments. Names stay the same in every language. */
export const LISTING_AREAS = ['Karon', 'Kamala', 'Bang Tao'] as const;

export type ListingArea = (typeof LISTING_AREAS)[number];

export interface ApartmentFilter {
  city?: CityId;
  district?: ListingArea;
  type?: PropertyType;
  ownership?: OwnershipType;
  status?: ListingStatus;
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  /** Exact `project` of the listings, e.g. all unit types of one development. */
  project?: string;
  sort?: ApartmentSort;
}

/** Budget steps (USD) offered in the price filters. */
export const PRICE_STEPS = [100_000, 200_000, 300_000, 500_000, 750_000, 1_000_000, 2_000_000];
