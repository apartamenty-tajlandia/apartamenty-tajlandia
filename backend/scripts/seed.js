import { loadConfig } from '../src/config.js';
import { connectMongo } from '../src/db/mongo.js';
import { seedArticles, seedDatabase } from '../src/db/seed.js';

const config = loadConfig();
const { client, db } = await connectMongo(config.mongoUri, config.mongoDbName);
try {
  // `--articles` leaves listings and cities untouched, e.g. after sample listings were deleted.
  if (process.argv.includes('--articles')) {
    const inserted = await seedArticles(db);
    console.log(`Nowe artykuły: ${inserted} (baza ${config.mongoDbName}).`);
  } else {
    const result = await seedDatabase(db);
    console.log(
      `Miasta: ${result.cities}, nowe apartamenty: ${result.apartmentsInserted}, ` +
        `nowe artykuły: ${result.articlesInserted} (baza ${config.mongoDbName}).`,
    );
  }
} finally {
  await client.close();
}
