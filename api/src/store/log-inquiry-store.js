import { randomUUID } from 'node:crypto';

/**
 * Temporary store: writes inquiries to the log only.
 * Replace with a Supabase-backed store exposing the same `save(inquiry)` method.
 */
export function createLogInquiryStore({ logger = console } = {}) {
  return {
    async save(inquiry) {
      const record = { id: randomUUID(), receivedAt: new Date().toISOString(), ...inquiry };
      logger.log('[zapytanie]', JSON.stringify(record));
      return record;
    },
  };
}
