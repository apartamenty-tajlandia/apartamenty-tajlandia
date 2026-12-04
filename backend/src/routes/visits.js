import { Router } from 'express';
import { limiter } from '../middleware/rate-limit.js';
import { validationError } from '../validation/common.js';
import { visitSchema } from '../validation/visit.js';

export function createVisitsRouter({ visits, apartments }) {
  const router = Router();
  const recordLimiter = limiter({ windowMs: 10 * 60_000, limit: 40 });

  router.post('/', recordLimiter, async (req, res, next) => {
    const parsed = visitSchema.safeParse(req.body);
    if (!parsed.success) return validationError(res, parsed.error);

    try {
      if (parsed.data.kind === 'apartment') {
        if (!(await apartments.isPublished(parsed.data.slug))) {
          res.status(404).json({ ok: false, error: 'not_found' });
          return;
        }
        await visits.increment('apartment', parsed.data.slug);
      } else {
        await visits.increment('site');
      }
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  return router;
}
