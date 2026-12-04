import { MongoMemoryServer } from 'mongodb-memory-server-core';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { connectMongo } from '../src/db/mongo.js';
import { seedDatabase } from '../src/db/seed.js';
import { createServices } from '../src/services.js';

export const ADMIN_PASSWORD = 'test-haslo-admina';

/** Starts an in-memory MongoDB with the seed data and an API server on a random port. */
export async function startTestServer({ notifier } = {}) {
  const mongo = await MongoMemoryServer.create();
  const config = loadConfig({
    MONGODB_URI: mongo.getUri(),
    MONGODB_DB: 'test',
    ADMIN_PASSWORD,
    ADMIN_TOKEN_SECRET: 'test-sekret',
  });
  const { client, db } = await connectMongo(config.mongoUri, config.mongoDbName);
  await seedDatabase(db);
  const silentLogger = { log() {}, error() {}, warn() {} };
  const services = createServices(db, config, { logger: silentLogger });
  if (notifier) services.notifier = notifier;

  const server = createApp(services).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const request = (path, { method = 'GET', body, raw, contentType, token } = {}) =>
    fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(raw !== undefined && { 'content-type': contentType }),
        ...(body !== undefined && { 'content-type': 'application/json' }),
        ...(token && { authorization: `Bearer ${token}` }),
      },
      body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });

  return {
    db,
    request,
    async stop() {
      await new Promise((resolve) => server.close(resolve));
      await client.close();
      await mongo.stop();
    },
  };
}

/** Attaches a freshly solved captcha so the inquiry is accepted. */
export async function withCaptcha(api, body) {
  const issued = await (await api.request('/api/inquiries/captcha')).json();
  const { captchaAnswerForTests } = await import('../src/captcha.js');
  return {
    ...body,
    captchaId: issued.id,
    captchaAnswer: captchaAnswerForTests(issued.id),
  };
}

export function futureDate(daysAhead) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysAhead);
  return date.toISOString().slice(0, 10);
}
