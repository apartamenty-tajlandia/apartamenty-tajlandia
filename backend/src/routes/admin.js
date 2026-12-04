import express, { Router } from 'express';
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
import { objectId, validationError } from '../validation/common.js';
import {
  inquiryIdSchema,
  inquiryListQuerySchema,
  inquiryStatusSchema,
} from '../validation/inquiry.js';
import {
  mailListQuerySchema,
  mailLayoutSchema,
  mailPlaceSchema,
  mailReplySchema,
  mailSendSchema,
  safeFileName,
  templateFileError,
  templateUploadQuerySchema,
} from '../validation/mail.js';
import { MailError } from '../mail/zoho-mail.js';

const loginSchema = z.object({ password: z.string().min(1).max(200) });

export function createAdminRouter({ auth, apartments, articles, cities, inquiries, mail, visits }) {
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
  const mailLimiter = limiter({ windowMs: 60_000, limit: 20 });

  router.get('/session', (_req, res) => res.json({ ok: true }));

  router.get('/visits', async (_req, res, next) => {
    try {
      res.json(await visits.counts());
    } catch (err) {
      next(err);
    }
  });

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

  router.get('/mail/folders', async (_req, res) => {
    res.json(await mail.listFolders());
  });

  router.get('/mail/messages', async (req, res) => {
    const parsed = mailListQuerySchema.safeParse(req.query);
    if (!parsed.success) return validationError(res, parsed.error);
    const { folder, page, limit } = parsed.data;
    res.json(await mail.list({ folderType: folder, page, limit }));
  });

  router.get('/mail/messages/:id', async (req, res) => {
    const id = objectId.safeParse(req.params.id);
    if (!id.success) return notFound(res);
    const message = await mail.get(id.data);
    if (!message) return notFound(res);
    res.json(message);
  });

  router.post('/mail/sync', mailLimiter, async (_req, res) => {
    await respondMail(res, () => mail.sync().then((result) => res.json(result)));
  });

  router.post('/mail/messages', mailLimiter, async (req, res) => {
    const parsed = mailSendSchema.safeParse(req.body);
    if (!parsed.success) return validationError(res, parsed.error);
    await respondMail(res, async () => {
      await mail.send(parsed.data);
      res.status(201).json({ ok: true });
    });
  });

  router.patch('/mail/messages/:id', writeLimiter, async (req, res) => {
    const id = objectId.safeParse(req.params.id);
    if (!id.success) return notFound(res);
    const parsed = mailPlaceSchema.safeParse(req.body);
    if (!parsed.success) return validationError(res, parsed.error);
    await respondMail(res, async () => {
      const updated = await mail.place(id.data, parsed.data.action);
      if (!updated) return notFound(res);
      res.json(updated);
    });
  });

  router.post('/mail/messages/:id/reply', mailLimiter, async (req, res) => {
    const id = objectId.safeParse(req.params.id);
    if (!id.success) return notFound(res);
    const parsed = mailReplySchema.safeParse(req.body);
    if (!parsed.success) return validationError(res, parsed.error);
    await respondMail(res, async () => {
      const result = await mail.reply(id.data, parsed.data);
      if (!result) return notFound(res);
      res.status(201).json(result);
    });
  });

  router.get('/mail/layout', async (_req, res) => {
    res.json(await mail.layout());
  });

  router.put('/mail/layout', writeLimiter, async (req, res) => {
    const parsed = mailLayoutSchema.safeParse(req.body);
    if (!parsed.success) return validationError(res, parsed.error);
    res.json(await mail.saveLayout(parsed.data));
  });

  router.get('/mail/templates', async (_req, res) => {
    res.json(await mail.listTemplates());
  });

  router.post(
    '/mail/templates',
    writeLimiter,
    express.raw({
      type: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
      limit: '5mb',
    }),
    async (req, res) => {
      const parsed = templateUploadQuerySchema.safeParse(req.query);
      if (!parsed.success) return validationError(res, parsed.error);
      const contentType = String(req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
      const bytes = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      const fileError = templateFileError(bytes, contentType);
      if (fileError) {
        res.status(400).json({ ok: false, error: fileError });
        return;
      }
      await respondMail(res, async () => {
        const created = await mail.saveTemplate({
          name: parsed.data.name,
          fileName: safeFileName(parsed.data.fileName),
          contentType,
          data: bytes,
        });
        res.status(201).json(created);
      });
    },
  );

  router.delete('/mail/templates/:id', writeLimiter, async (req, res) => {
    const id = objectId.safeParse(req.params.id);
    if (!id.success || !(await mail.removeTemplate(id.data))) return notFound(res);
    res.json({ ok: true });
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

async function respondMail(res, action) {
  try {
    await action();
  } catch (err) {
    if (!(err instanceof MailError)) throw err;
    const status =
      err.code === 'mail_disabled'
        ? 503
        : err.code === 'mail_not_synced' ||
            err.code === 'mail_not_incoming' ||
            err.code === 'mail_template_exists' ||
            err.code === 'mail_template_limit'
          ? 409
          : err.code === 'mail_template_missing'
            ? 404
            : 502;
    res.status(status).json({ ok: false, error: err.code });
  }
}

async function respondWithConflicts(res, action) {
  try {
    await action();
  } catch (err) {
    if (!(err instanceof ConflictError)) throw err;
    res.status(409).json({ ok: false, error: err.code });
  }
}
