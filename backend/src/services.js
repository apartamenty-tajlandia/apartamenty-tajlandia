import { createAdminAuth } from './auth/admin-auth.js';
import { createNotifier } from './notifications/notifier.js';
import { createApartmentRepository, createCityRepository } from './repositories/apartments.js';
import { createArticleRepository } from './repositories/articles.js';
import { createMongoInquiryStore } from './store/mongo-inquiry-store.js';

/** Wires every dependency of `createApp` from one database handle and the loaded config. */
export function createServices(db, config, { logger = console } = {}) {
  return {
    allowedOrigins: config.allowedOrigins,
    auth: createAdminAuth(config.admin),
    apartments: createApartmentRepository(db),
    articles: createArticleRepository(db),
    cities: createCityRepository(db),
    inquiryStore: createMongoInquiryStore(db),
    notifier: createNotifier(config.notifications, { logger }),
  };
}
