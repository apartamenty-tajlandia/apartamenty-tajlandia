import { z } from 'zod';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'invalid_date');

export const inquirySchema = z
  .object({
    type: z.enum(['booking', 'contact']),
    name: z.string().trim().min(2).max(100),
    email: z.email().max(200),
    phone: z.string().trim().max(40).optional().default(''),
    message: z.string().trim().max(2000).optional().default(''),
    apartmentSlug: z
      .string()
      .regex(/^[a-z0-9-]{1,80}$/)
      .optional(),
    checkIn: isoDate.optional(),
    checkOut: isoDate.optional(),
    guests: z.number().int().min(1).max(20).optional(),
    locale: z.enum(['pl', 'en']).default('pl'),
    // Honeypot: real users never see this field, bots tend to fill it.
    website: z.string().max(0).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.type === 'contact') {
      if (data.message.length < 10) {
        ctx.addIssue({ code: 'custom', path: ['message'], message: 'message_too_short' });
      }
      return;
    }

    for (const field of ['apartmentSlug', 'checkIn', 'checkOut', 'guests']) {
      if (data[field] === undefined) {
        ctx.addIssue({ code: 'custom', path: [field], message: 'required' });
      }
    }
    if (data.checkIn && data.checkOut) {
      const today = new Date().toISOString().slice(0, 10);
      if (data.checkIn < today) {
        ctx.addIssue({ code: 'custom', path: ['checkIn'], message: 'date_in_past' });
      }
      if (data.checkOut <= data.checkIn) {
        ctx.addIssue({ code: 'custom', path: ['checkOut'], message: 'checkout_before_checkin' });
      }
    }
  });
