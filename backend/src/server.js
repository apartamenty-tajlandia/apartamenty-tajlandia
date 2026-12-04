import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { connectMongo } from './db/mongo.js';
import { createServices } from './services.js';

const config = loadConfig();
const { client, db } = await connectMongo(config.mongoUri, config.mongoDbName);
const services = createServices(db, config);

if (!services.auth.enabled) {
  console.warn('Panel admina wyłączony: ustaw ADMIN_PASSWORD i ADMIN_TOKEN_SECRET.');
}
if (!services.mail.enabled) {
  console.warn(
    'Poczta wyłączona: ustaw ZOHO_MAIL_CLIENT_ID, ZOHO_MAIL_CLIENT_SECRET i ZOHO_MAIL_REFRESH_TOKEN.',
  );
}
if (!services.notifier.channels.length) {
  console.warn('Powiadomienia wyłączone: ustaw SMTP_* + NOTIFY_EMAIL lub CALLMEBOT_*.');
}

const server = createApp(services).listen(config.port, () => {
  console.log(`API Apartamenty Tajlandia nasłuchuje na porcie ${config.port}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    server.close(() => client.close().finally(() => process.exit(0)));
  });
}
