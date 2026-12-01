import { z } from 'zod';
import { cityId, objectId, page, slug } from './common.js';

export const LOCALES = ['pl', 'en', 'ru', 'de', 'zh'];

export const PROPERTY_TYPES = ['condo', 'villa', 'house', 'land'];

/** Foreigners may own condos outright (49% foreign quota); land and houses only via lease or a Thai company. */
export const OWNERSHIP_TYPES = ['foreign-freehold', 'leasehold', 'thai-company'];

export const LISTING_STATUSES = ['ready', 'off-plan'];

export const AMENITIES = [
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
];

export const SORTS = ['recommended', 'price-asc', 'price-desc', 'newest', 'yield'];

const MAX_PRICE_USD = 1_000_000_000;

/** Polish and English are required; the other languages fall back to English on the site. */
const localized = (max) =>
  z.object({
    pl: z.string().trim().min(1).max(max),
    en: z.string().trim().min(1).max(max),
    ru: z.string().trim().max(max).default(''),
    de: z.string().trim().max(max).default(''),
    zh: z.string().trim().max(max).default(''),
  });

const yearMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'invalid_month');
const percent = z.number().min(0).max(30).nullable().default(null);

export const apartmentInputSchema = z
  .object({
    slug,
    title: z.string().trim().min(2).max(120),
    city: cityId,
    district: z.string().trim().min(1).max(120),
    propertyType: z.enum(PROPERTY_TYPES),
    ownership: z.enum(OWNERSHIP_TYPES),
    status: z.enum(LISTING_STATUSES),
    completionDate: yearMonth.nullable().default(null),
    developer: z.string().trim().max(120).default(''),
    project: z.string().trim().max(120).default(''),
    floor: z.number().int().min(-5).max(200).nullable().default(null),
    yearBuilt: z.number().int().min(1950).max(2100).nullable().default(null),
    headline: localized(200),
    description: z.array(localized(3000)).min(1).max(10),
    bedrooms: z.number().int().min(0).max(50),
    bathrooms: z.number().int().min(0).max(50),
    areaM2: z.number().int().min(1).max(1_000_000),
    landAreaM2: z.number().int().min(1).max(10_000_000).nullable().default(null),
    price: z.number().int().min(1).max(MAX_PRICE_USD),
    guaranteedReturnPct: percent,
    guaranteedReturnYears: z.number().int().min(1).max(30).nullable().default(null),
    projectedYieldPct: percent,
    featured: z.boolean(),
    published: z.boolean(),
    images: z.array(z.url({ protocol: /^https$/ }).max(500)).min(1).max(20),
    amenities: z.array(z.enum(AMENITIES)).max(AMENITIES.length),
    location: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }),
  })
  .superRefine((data, ctx) => {
    if (data.status === 'off-plan' && !data.completionDate) {
      ctx.addIssue({ code: 'custom', path: ['completionDate'], message: 'required' });
    }
    if (data.guaranteedReturnPct !== null && data.guaranteedReturnYears === null) {
      ctx.addIssue({ code: 'custom', path: ['guaranteedReturnYears'], message: 'required' });
    }
  });

export const apartmentUpdateSchema = apartmentInputSchema.and(
  z.object({ version: z.number().int().min(1) }),
);

export const searchQuerySchema = z
  .object({
    city: cityId.optional(),
    type: z.enum(PROPERTY_TYPES).optional(),
    ownership: z.enum(OWNERSHIP_TYPES).optional(),
    status: z.enum(LISTING_STATUSES).optional(),
    minPrice: z.coerce.number().int().min(1).max(MAX_PRICE_USD).optional(),
    maxPrice: z.coerce.number().int().min(1).max(MAX_PRICE_USD).optional(),
    bedrooms: z.coerce.number().int().min(1).max(10).optional(),
    project: z.string().trim().min(1).max(120).optional(),
    sort: z.enum(SORTS).default('recommended'),
    page,
    limit: z.coerce.number().int().min(1).max(48).default(12),
  })
  .refine((query) => !query.minPrice || !query.maxPrice || query.minPrice <= query.maxPrice, {
    path: ['maxPrice'],
    message: 'max_below_min',
  });

export const featuredQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(12).default(4),
});

export const adminListQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  page,
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const apartmentIdSchema = objectId;
export const slugSchema = slug;
