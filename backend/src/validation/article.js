import { z } from 'zod';
import { isoDate, localized, objectId, page, slug } from './common.js';

export const ARTICLE_CATEGORIES = ['phuket', 'thailand', 'buying', 'living'];

/** Either an absolute https URL or a photo shipped with the site under `/media/`. */
const imageRef = z.union([
  z.url({ protocol: /^https$/ }).max(500),
  z.string().regex(/^\/media\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:webp|jpe?g|png)$/),
]);

export const articleInputSchema = z.object({
  slug,
  category: z.enum(ARTICLE_CATEGORIES),
  title: localized(160),
  excerpt: localized(400),
  /** Plain text: blank lines separate paragraphs, `## ` starts a subheading, `- ` a list item. */
  body: localized(20_000),
  coverImage: imageRef,
  publishedAt: isoDate,
  published: z.boolean(),
});

export const articleUpdateSchema = articleInputSchema.extend({ version: z.number().int().min(1) });

export const articleListQuerySchema = z.object({
  category: z.enum(ARTICLE_CATEGORIES).optional(),
  page,
  limit: z.coerce.number().int().min(1).max(24).default(9),
});

export const articleIdSchema = objectId;
