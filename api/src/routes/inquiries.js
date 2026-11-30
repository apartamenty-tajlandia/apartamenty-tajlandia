import { createHash } from 'node:crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { createLogInquiryStore } from '../store/log-inquiry-store.js';
import { inquirySchema } from '../validation/inquiry.js';

const DUPLICATE_WINDOW_MS = 2 * 60_000;
const MAX_TRACKED_SUBMISSIONS = 5_000;

export function createInquiriesRouter({ store = createLogInquiryStore() } = {}) {
  const router = Router();
  // In-memory lock against double submits; enough for a single free-tier instance.
  const recentSubmissions = new Map();

  const submitLimiter = rateLimit({
    windowMs: 10 * 60_000,
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { ok: false, error: 'too_many_requests' },
  });

  router.post('/', submitLimiter, async (req, res, next) => {
    const parsed = inquirySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: 'validation_failed',
        fields: parsed.error.issues.map((issue) => issue.path.join('.')),
      });
      return;
    }

    const { website: _honeypot, ...inquiry } = parsed.data;
    const now = Date.now();
    const fingerprint = createHash('sha256')
      .update(
        [
          inquiry.type,
          inquiry.email.toLowerCase(),
          inquiry.apartmentSlug,
          inquiry.checkIn,
          inquiry.checkOut,
        ].join('|'),
      )
      .digest('hex');

    pruneExpired(recentSubmissions, now);
    if (recentSubmissions.has(fingerprint)) {
      res.status(409).json({ ok: false, error: 'duplicate' });
      return;
    }
    recentSubmissions.set(fingerprint, now);

    try {
      const saved = await store.save(inquiry);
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
