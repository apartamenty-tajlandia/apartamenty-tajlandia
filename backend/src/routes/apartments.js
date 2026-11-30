import { Router } from 'express';
import { publicCache } from '../middleware/rate-limit.js';
import { validationError } from '../validation/common.js';
import {
  featuredQuerySchema,
  searchQuerySchema,
  slugSchema,
} from '../validation/apartment.js';

export function createApartmentsRouter({ apartments }) {
  const router = Router();
  router.use(publicCache);

  router.get('/', async (req, res) => {
    const parsed = searchQuerySchema.safeParse(req.query);
    if (!parsed.success) return validationError(res, parsed.error);
    res.json(await apartments.search(parsed.data));
  });

  router.get('/featured', async (req, res) => {
    const parsed = featuredQuerySchema.safeParse(req.query);
    if (!parsed.success) return validationError(res, parsed.error);
    res.json(await apartments.featured(parsed.data.limit));
  });

  router.get('/:slug', async (req, res) => {
    const parsed = slugSchema.safeParse(req.params.slug);
    const apartment = parsed.success ? await apartments.bySlug(parsed.data) : null;
    if (!apartment) {
      res.status(404).json({ ok: false, error: 'not_found' });
      return;
    }
    res.json(apartment);
  });

  return router;
}

export function createCitiesRouter({ cities }) {
  const router = Router();
  router.get('/', publicCache, async (_req, res) => {
    res.json(await cities.list());
  });
  return router;
}
