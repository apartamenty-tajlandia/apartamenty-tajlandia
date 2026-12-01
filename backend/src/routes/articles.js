import { Router } from 'express';
import { publicCache } from '../middleware/rate-limit.js';
import { articleListQuerySchema } from '../validation/article.js';
import { slug, validationError } from '../validation/common.js';

export function createArticlesRouter({ articles }) {
  const router = Router();
  router.use(publicCache);

  router.get('/', async (req, res) => {
    const parsed = articleListQuerySchema.safeParse(req.query);
    if (!parsed.success) return validationError(res, parsed.error);
    res.json(await articles.list(parsed.data));
  });

  router.get('/:slug', async (req, res) => {
    const parsed = slug.safeParse(req.params.slug);
    const article = parsed.success ? await articles.bySlug(parsed.data) : null;
    if (!article) {
      res.status(404).json({ ok: false, error: 'not_found' });
      return;
    }
    res.json(article);
  });

  return router;
}
