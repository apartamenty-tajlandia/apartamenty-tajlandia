import { loadConfig } from '../src/config.js';
import { connectMongo } from '../src/db/mongo.js';
import { seedDatabase } from '../src/db/seed.js';

const config = loadConfig();
const { client, db } = await connectMongo(config.mongoUri, config.mongoDbName);
try {
  const result = await seedDatabase(db);
  console.log(
    `Miasta: ${result.cities}, nowe apartamenty: ${result.apartmentsInserted} (baza ${config.mongoDbName}).`,
  );
} finally {
  await client.close();
}
