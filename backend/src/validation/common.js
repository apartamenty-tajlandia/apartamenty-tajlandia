import { z } from 'zod';

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'invalid_date');

export const slug = z.string().regex(/^[a-z0-9-]{1,80}$/);

export const cityId = z.string().regex(/^[a-z0-9-]{1,40}$/);

export const objectId = z.string().regex(/^[a-f0-9]{24}$/);

export const page = z.coerce.number().int().min(1).max(1000).default(1);

/** Polish and English are required; the other languages fall back to English on the site. */
export const localized = (max) =>
  z.object({
    pl: z.string().trim().min(1).max(max),
    en: z.string().trim().min(1).max(max),
    ru: z.string().trim().max(max).default(''),
    de: z.string().trim().max(max).default(''),
    zh: z.string().trim().max(max).default(''),
  });

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function validationError(res, error) {
  res.status(400).json({
    ok: false,
    error: 'validation_failed',
    fields: error.issues.map((issue) => issue.path.join('.')),
  });
}
