import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { createInquiriesRouter } from './routes/inquiries.js';

const DEFAULT_ORIGINS = ['http://localhost:4200', 'http://localhost:4201'];

export function parseOrigins(value) {
  const origins = (value ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  return origins.length ? origins : DEFAULT_ORIGINS;
}

export function createApp({
  allowedOrigins = parseOrigins(process.env.CORS_ORIGINS),
  inquiryStore,
} = {}) {
  const app = express();

  // Render and Vercel sit behind a proxy; without this every client shares one rate-limit bucket.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(helmet());
  app.use(cors({ origin: allowedOrigins, methods: ['GET', 'POST'] }));
  app.use(express.json({ limit: '10kb' }));
  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: 120,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { ok: false, error: 'too_many_requests' },
    }),
  );

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/inquiries', createInquiriesRouter({ store: inquiryStore }));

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
