import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { limiter } from './middleware/rate-limit.js';
import { createAdminRouter } from './routes/admin.js';
import { createApartmentsRouter, createCitiesRouter } from './routes/apartments.js';
import { createArticlesRouter } from './routes/articles.js';
import { createInquiriesRouter } from './routes/inquiries.js';
import { createVisitsRouter } from './routes/visits.js';

export function createApp({
  allowedOrigins,
  auth,
  apartments,
  articles,
  cities,
  inquiryStore,
  notifier,
  mail,
  visits,
}) {
  const app = express();

  // Render and Vercel sit behind a proxy; without this every client shares one rate-limit bucket.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigins,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 600,
    }),
  );
  app.use(limiter({ windowMs: 60_000, limit: 120 }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/apartments', createApartmentsRouter({ apartments }));
  app.use('/api/cities', createCitiesRouter({ cities }));
  app.use('/api/articles', createArticlesRouter({ articles }));
  app.use(
    '/api/visits',
    express.json({ limit: '1kb' }),
    createVisitsRouter({ visits, apartments }),
  );
  app.use(
    '/api/inquiries',
    express.json({ limit: '10kb' }),
    createInquiriesRouter({ store: inquiryStore, apartments, notifier }),
  );
  app.use(
    '/api/admin',
    (req, res, next) => {
      // Template files arrive as raw bytes. Every other admin body stays a small JSON document.
      if (req.method === 'POST' && req.path === '/mail/templates') {
        next();
        return;
      }
      express.json({ limit: '400kb' })(req, res, next);
    },
    createAdminRouter({ auth, apartments, articles, cities, inquiries: inquiryStore, mail, visits }),
  );

  app.use((_req, res) => {
    res.status(404).json({ ok: false, error: 'not_found' });
  });

  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
      res.status(400).json({ ok: false, error: 'invalid_body' });
      return;
    }
    console.error(err);
    res.status(500).json({ ok: false, error: 'internal_error' });
  });

  return app;
}
