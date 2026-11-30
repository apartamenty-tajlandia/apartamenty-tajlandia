import { createHash } from 'node:crypto';
import { Router } from 'express';
import { limiter } from '../middleware/rate-limit.js';
import { validationError } from '../validation/common.js';
import { inquirySchema } from '../validation/inquiry.js';

const DUPLICATE_WINDOW_MS = 2 * 60_000;
const MAX_TRACKED_SUBMISSIONS = 5_000;

export function createInquiriesRouter({ store, apartments, notifier }) {
  const router = Router();
  // In-memory lock against double submits; enough for a single free-tier instance.
  const recentSubmissions = new Map();

  const submitLimiter = limiter({ windowMs: 10 * 60_000, limit: 5 });

  router.post('/', submitLimiter, async (req, res, next) => {
    const parsed = inquirySchema.safeParse(req.body);
    if (!parsed.success) return validationError(res, parsed.error);

    const { website: _honeypot, ...inquiry } = parsed.data;
    const now = Date.now();
    const fingerprint = createHash('sha256')
      .update(
        [inquiry.type, inquiry.email.toLowerCase(), inquiry.apartmentSlug, inquiry.interest].join(
          '|',
        ),
      )
      .digest('hex');

    pruneExpired(recentSubmissions, now);
    if (recentSubmissions.has(fingerprint)) {
      res.status(409).json({ ok: false, error: 'duplicate' });
      return;
    }
    recentSubmissions.set(fingerprint, now);

    try {
      if (inquiry.type === 'offer' && !(await apartments.isPublished(inquiry.apartmentSlug))) {
        recentSubmissions.delete(fingerprint);
        res.status(409).json({ ok: false, error: 'unavailable' });
        return;
      }
      const saved = await store.save(inquiry);
      notifier?.notifyInquiry(saved);
      res.status(201).json({ ok: true, id: saved.id });
    } catch (err) {
      recentSubmissions.delete(fingerprint);
      next(err);
    }
  });

  return router;
}

function pruneExpired(submissions, now) {
  for (const [key, timestamp] of submissions) {
    if (now - timestamp < DUPLICATE_WINDOW_MS && submissions.size <= MAX_TRACKED_SUBMISSIONS) {
      break;
    }
    submissions.delete(key);
  }
}
