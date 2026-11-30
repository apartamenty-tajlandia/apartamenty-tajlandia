import rateLimit from 'express-rate-limit';

export function limiter({ windowMs, limit, ...options }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { ok: false, error: 'too_many_requests' },
    ...options,
  });
}

/** Short shared caching for public catalogue reads keeps load low when many visitors browse. */
export function publicCache(_req, res, next) {
  res.set('Cache-Control', 'public, max-age=60');
  next();
}
