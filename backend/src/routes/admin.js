import { Router } from 'express';
import { z } from 'zod';
import { limiter } from '../middleware/rate-limit.js';
import { ConflictError } from '../repositories/common.js';
import {
  adminListQuerySchema,
  apartmentIdSchema,
  apartmentInputSchema,
  apartmentUpdateSchema,
} from '../validation/apartment.js';
import { articleIdSchema, articleInputSchema, articleUpdateSchema } from '../validation/article.js';
import { validationError } from '../validation/common.js';
import {
  inquiryIdSchema,
  inquiryListQuerySchema,
  inquiryStatusSchema,
} from '../validation/inquiry.js';

const loginSchema = z.object({ password: z.string().min(1).max(200) });

export function createAdminRouter({ auth, apartments, articles, cities, inquiries }) {
  const router = Router();

  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!auth.enabled) {
      res.status(503).json({ ok: false, error: 'admin_disabled' });
      return;
    }
    next();
  });

  // Failed logins only: 5 wrong passwords per 15 minutes locks the IP out.
  const loginLimiter = limiter({ windowMs: 15 * 60_000, limit: 5, skipSuccessfulRequests: true });
  router.post('/login', loginLimiter, (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    const session = parsed.success ? auth.login(parsed.data.password) : null;
    if (!session) {
      res.status(401).json({ ok: false, error: 'invalid_credentials' });
      return;
    }
    res.json({ ok: true, ...session });
  });

  router.use(auth.middleware());
  router.use(limiter({ windowMs: 60_000, limit: 300 }));
  const writeLimiter = limiter({ windowMs: 60_000, limit: 30 });

  router.get('/session', (_req, res) => res.json({ ok: true }));

  router.get('/cities', async (_req, res) => {
    res.json(await cities.list());
  });

  router.get('/apartments', async (req, res) => {
    const parsed = adminListQuerySchema.safeParse(req.query);
    if (!parsed.success) return validationError(res, parsed.error);
    res.json(await apartments.adminList(parsed.data));
  });

  router.get('/apartments/:id', async (req, res) => {
    const id = apartmentIdSchema.safeParse(req.params.id);
    const apartment = id.success ? await apartments.adminGet(id.data) : null;
    if (!apartment) return notFound(res);
    res.json(apartment);
  });

  router.post('/apartments', writeLimiter, async (req, res) => {
    const parsed = apartmentInputSchema.safeParse(req.body);
    if (!parsed.success) return validationError(res, parsed.error);
    await respondWithConflicts(res, async () => {
      res.status(201).json(await apartments.create(parsed.data));
    });
  });

  router.put('/apartments/:id', writeLimiter, async (req, res) => {
    const id = apartmentIdSchema.safeParse(req.params.id);
    if (!id.success) return notFound(res);
    const parsed = apartmentUpdateSchema.safeParse(req.body);
    if (!parsed.success) return validationError(res, parsed.error);
    await respondWithConflicts(res, async () => {
      const updated = await apartments.update(id.data, parsed.data);
      if (!updated) return notFound(res);
      res.json(updated);
    });
  });

  router.delete('/apartments/:id', writeLimiter, async (req, res) => {
    const id = apartmentIdSchema.safeParse(req.params.id);
    if (!id.success || !(await apartments.remove(id.data))) return notFound(res);
    res.json({ ok: true });
  });

  router.get('/articles', async (req, res) => {
    const parsed = adminListQuerySchema.safeParse(req.query);
    if (!parsed.success) return validationError(res, parsed.error);
    res.json(await articles.adminList(parsed.data));
  });

  router.get('/articles/:id', async (req, res) => {
    const id = articleIdSchema.safeParse(req.params.id);
    const article = id.success ? await articles.adminGet(id.data) : null;
    if (!article) return notFound(res);
    res.json(article);
  });

  router.post('/articles', writeLimiter, async (req, res) => {
    const parsed = articleInputSchema.safeParse(req.body);
    if (!parsed.success) return validationError(res, parsed.error);
    await respondWithConflicts(res, async () => {
      res.status(201).json(await articles.create(parsed.data));
    });
  });

  router.put('/articles/:id', writeLimiter, async (req, res) => {
    const id = articleIdSchema.safeParse(req.params.id);
    if (!id.success) return notFound(res);
    const parsed = articleUpdateSchema.safeParse(req.body);
    if (!parsed.success) return validationError(res, parsed.error);
    await respondWithConflicts(res, async () => {
      const updated = await articles.update(id.data, parsed.data);
      if (!updated) return notFound(res);
      res.json(updated);
    });
  });

  router.delete('/articles/:id', writeLimiter, async (req, res) => {
    const id = articleIdSchema.safeParse(req.params.id);
    if (!id.success || !(await articles.remove(id.data))) return notFound(res);
    res.json({ ok: true });
  });

  router.get('/inquiries', async (req, res) => {
    const parsed = inquiryListQuerySchema.safeParse(req.query);
    if (!parsed.success) return validationError(res, parsed.error);
    res.json(await inquiries.list(parsed.data));
  });

  router.patch('/inquiries/:id', writeLimiter, async (req, res) => {
    const id = inquiryIdSchema.safeParse(req.params.id);
    if (!id.success) return notFound(res);
    const parsed = inquiryStatusSchema.safeParse(req.body);
    if (!parsed.success) return validationError(res, parsed.error);
    const updated = await inquiries.setStatus(id.data, parsed.data.status);
    if (!updated) return notFound(res);
    res.json(updated);
  });

  return router;
}

function notFound(res) {
  res.status(404).json({ ok: false, error: 'not_found' });
}

async function respondWithConflicts(res, action) {
  try {
    await action();
  } catch (err) {
    if (!(err instanceof ConflictError)) throw err;
    res.status(409).json({ ok: false, error: err.code });
  }
}
