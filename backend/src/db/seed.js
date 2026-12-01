import { createApartmentRepository, normalize } from '../repositories/apartments.js';
import { normalizeArticle } from '../repositories/articles.js';
import { apartmentInputSchema } from '../validation/apartment.js';
import { articleInputSchema } from '../validation/article.js';
import { SEED_ARTICLES } from './seed-articles.js';
import { SEED_APARTMENTS, SEED_CITIES } from './seed-data.js';

/**
 * Idempotent: cities are upserted, listings and articles are inserted only when their slug is
 * missing, so running it again never overwrites changes made in the admin panel.
 */
export async function seedDatabase(db) {
  await db.collection('cities').bulkWrite(
    SEED_CITIES.map(({ id, ...city }, sortOrder) => ({
      updateOne: {
        filter: { _id: id },
        update: { $set: { ...city, sortOrder }, $setOnInsert: { apartmentCount: 0 } },
        upsert: true,
      },
    })),
  );

  const cityNames = new Map(SEED_CITIES.map((city) => [city.id, city.name]));
  const start = Date.now();
  const result = await db.collection('apartments').bulkWrite(
    SEED_APARTMENTS.map((raw, index) => {
      const apartment = normalize(apartmentInputSchema.parse(raw));
      // Distinct timestamps keep the "newest" order stable and in file order.
      const createdAt = new Date(start - index * 60_000);
      return {
        updateOne: {
          filter: { slug: apartment.slug },
          update: {
            $setOnInsert: {
              ...apartment,
              cityName: cityNames.get(apartment.city),
              version: 1,
              createdAt,
              updatedAt: createdAt,
            },
          },
          upsert: true,
        },
      };
    }),
  );

  const articlesInserted = await seedArticles(db);

  await createApartmentRepository(db).refreshCityCounts(SEED_CITIES.map((city) => city.id));
  return {
    cities: SEED_CITIES.length,
    apartmentsInserted: result.upsertedCount,
    articlesInserted,
  };
}

/** Inserts the blog articles whose slug is missing; returns how many were added. */
export async function seedArticles(db) {
  const now = new Date();
  const result = await db.collection('articles').bulkWrite(
    SEED_ARTICLES.map((raw) => {
      const article = normalizeArticle(articleInputSchema.parse(raw));
      return {
        updateOne: {
          filter: { slug: article.slug },
          update: { $setOnInsert: { ...article, version: 1, createdAt: now, updatedAt: now } },
          upsert: true,
        },
      };
    }),
  );
  return result.upsertedCount;
}
