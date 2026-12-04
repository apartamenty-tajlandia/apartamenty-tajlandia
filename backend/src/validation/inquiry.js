import { z } from 'zod';
import { LOCALES } from './apartment.js';
import { isoDate, objectId, page, slug, todayIso } from './common.js';

export const INQUIRY_STATUSES = ['new', 'answered', 'archived'];

export const INQUIRY_INTERESTS = ['info', 'viewing', 'video-call'];

export const INQUIRY_BEDROOMS = ['any', '1', '2', '3', '4', 'penthouse'];

export const inquirySchema = z
  .object({
    type: z.enum(['offer', 'contact']),
    name: z.string().trim().min(2).max(100),
    email: z.email().max(200),
    phone: z.string().trim().max(40).optional().default(''),
    country: z.string().trim().max(60).optional().default(''),
    message: z.string().trim().max(2000).optional().default(''),
    bedrooms: z.enum(INQUIRY_BEDROOMS).optional(),
    priceLimit: z.number().int().min(1).max(100_000_000).optional(),
    apartmentSlug: slug.optional(),
    interest: z.enum(INQUIRY_INTERESTS).optional(),
    preferredDate: isoDate.optional(),
    locale: z.enum(LOCALES).default('en'),
    // Honeypot: real users never see this field, bots tend to fill it.
    website: z.string().max(0).optional(),
    captchaId: z.string().regex(/^[a-f0-9]{32}$/),
    captchaAnswer: z.string().trim().min(4).max(8),
  })
  .superRefine((data, ctx) => {
    if (data.type === 'contact') {
      if (data.message.length < 10) {
        ctx.addIssue({ code: 'custom', path: ['message'], message: 'message_too_short' });
      }
      return;
    }
    for (const field of ['apartmentSlug', 'interest']) {
      if (data[field] === undefined) {
        ctx.addIssue({ code: 'custom', path: [field], message: 'required' });
      }
    }
    if (data.preferredDate && data.preferredDate < todayIso()) {
      ctx.addIssue({ code: 'custom', path: ['preferredDate'], message: 'date_in_past' });
    }
  });

export const inquiryListQuerySchema = z.object({
  status: z.enum(INQUIRY_STATUSES).optional(),
  page,
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const inquiryStatusSchema = z.object({ status: z.enum(INQUIRY_STATUSES) });

export const inquiryIdSchema = objectId;
