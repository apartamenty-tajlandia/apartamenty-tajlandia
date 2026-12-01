import { ObjectId } from 'mongodb';
import {
  ConflictError,
  QUERY_TIMEOUT_MS,
  mapDuplicateSlug,
  slugPrefixQuery,
  toAdmin,
  toPublic,
} from './common.js';

/** Fields the blog cards need; the body loads only on the article page. */
const SUMMARY_PROJECTION = {
  slug: 1,
  category: 1,
  title: 1,
  excerpt: 1,
  coverImage: 1,
  publishedAt: 1,
  readMinutes: 1,
};

const NEWEST_FIRST = { publishedAt: -1, _id: -1 };

const WORDS_PER_MINUTE = 200;

export function createArticleRepository(db) {
  const articles = db.collection('articles');

  return {
    async list({ category, page, limit }) {
      const query = { published: true, ...(category && { category }) };
      const [docs, total] = await Promise.all([
        articles
          .find(query, { projection: SUMMARY_PROJECTION, maxTimeMS: QUERY_TIMEOUT_MS })
          .sort(NEWEST_FIRST)
          .skip((page - 1) * limit)
          .limit(limit)
          .toArray(),
        articles.countDocuments(query, { maxTimeMS: QUERY_TIMEOUT_MS }),
      ]);
      return { items: docs.map(toPublic), total, page, limit };
    },

    async bySlug(slug) {
      const doc = await articles.findOne({ slug, published: true }, { maxTimeMS: QUERY_TIMEOUT_MS });
      return doc ? toPublic(doc) : null;
    },

    async adminList({ q, page, limit }) {
      const query = slugPrefixQuery(q);
      const [docs, total] = await Promise.all([
        articles
          .find(query, {
            projection: { ...SUMMARY_PROJECTION, published: 1, updatedAt: 1, version: 1 },
            maxTimeMS: QUERY_TIMEOUT_MS,
          })
          .sort(query.slug ? { slug: 1 } : { updatedAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .toArray(),
        articles.countDocuments(query, { maxTimeMS: QUERY_TIMEOUT_MS }),
      ]);
      return { items: docs.map(toAdmin), total, page, limit };
    },

    async adminGet(id) {
      const doc = await articles.findOne({ _id: new ObjectId(id) });
      return doc ? toAdmin(doc) : null;
    },

    async create(input) {
      const now = new Date();
      const doc = { ...normalizeArticle(input), version: 1, createdAt: now, updatedAt: now };
      try {
        const { insertedId } = await articles.insertOne(doc);
        return toAdmin({ ...doc, _id: insertedId });
      } catch (err) {
        throw mapDuplicateSlug(err);
      }
    },

    /** Optimistic lock: the update applies only if nobody saved a newer version in between. */
    async update(id, { version, ...input }) {
      const _id = new ObjectId(id);
      let updated;
      try {
        updated = await articles.findOneAndUpdate(
          { _id, version },
          { $set: { ...normalizeArticle(input), updatedAt: new Date() }, $inc: { version: 1 } },
          { returnDocument: 'after' },
        );
      } catch (err) {
        throw mapDuplicateSlug(err);
      }
      if (updated) return toAdmin(updated);
      if (!(await articles.countDocuments({ _id }, { limit: 1 }))) return null;
      throw new ConflictError('version_conflict');
    },

    async remove(id) {
      const removed = await articles.findOneAndDelete({ _id: new ObjectId(id) });
      return Boolean(removed);
    },
  };
}

/** Reading time is stored with the article so lists never have to count words. */
export function normalizeArticle(input) {
  const words = input.body.pl.split(/\s+/).filter(Boolean).length;
  return { ...input, readMinutes: Math.max(1, Math.round(words / WORDS_PER_MINUTE)) };
}
