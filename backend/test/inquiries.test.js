import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { futureDate, startTestServer } from './helpers.js';

describe('POST /api/inquiries', () => {
  let api;
  const notified = [];

  before(async () => {
    api = await startTestServer({
      notifier: { channels: ['test'], notifyInquiry: async (inquiry) => notified.push(inquiry) },
    });
  });

  after(() => api.stop());

  const post = (body) => api.request('/api/inquiries', { method: 'POST', body });

  it('stores a valid offer inquiry and sends a notification', async () => {
    const res = await post({
      type: 'offer',
      name: 'John Smith',
      email: 'john@example.com',
      country: 'United Kingdom',
      apartmentSlug: 'kata-ocean-residence-2br',
      interest: 'viewing',
      preferredDate: futureDate(30),
      locale: 'en',
    });
    assert.equal(res.status, 201);
    const { id } = await res.json();
    const stored = await api.db.collection('inquiries').findOne({});
    assert.equal(stored._id.toHexString(), id);
    assert.equal(stored.status, 'new');
    assert.equal(stored.country, 'United Kingdom');
    assert.equal(notified.length, 1);
  });

  it('rejects the same inquiry submitted twice', async () => {
    const body = {
      type: 'contact',
      name: 'Anna',
      email: 'anna@example.com',
      message: 'Dzień dobry, mam pytanie.',
    };
    assert.equal((await post(body)).status, 201);
    assert.equal((await post(body)).status, 409);
  });

  it('rejects an offer inquiry without a listing', async () => {
    const res = await post({ type: 'offer', name: 'Jan', email: 'jan2@example.com' });
    assert.equal(res.status, 400);
    const json = await res.json();
    assert.ok(json.fields.includes('apartmentSlug'));
    assert.ok(json.fields.includes('interest'));
  });

  it('rejects filled honeypot', async () => {
    const res = await post({
      type: 'contact',
      name: 'Bot',
      email: 'bot@example.com',
      message: 'Kup teraz tanio!!!',
      website: 'x',
    });
    assert.equal(res.status, 400);
  });

  it('limits submissions per client', async () => {
    const res = await post({
      type: 'contact',
      name: 'Ewa',
      email: 'ewa@example.com',
      message: 'Kolejne pytanie o ofertę.',
    });
    assert.equal(res.status, 429);
  });
});

describe('POST /api/inquiries for unavailable listings', () => {
  let api;

  before(async () => {
    api = await startTestServer();
    await api.db
      .collection('apartments')
      .updateOne({ slug: 'nimman-garden-house' }, { $set: { published: false } });
  });

  after(() => api.stop());

  const offer = (apartmentSlug, email) =>
    api.request('/api/inquiries', {
      method: 'POST',
      body: { type: 'offer', name: 'Jan Kowalski', email, apartmentSlug, interest: 'info' },
    });

  it('rejects an unpublished listing', async () => {
    const res = await offer('nimman-garden-house', 'jan@example.com');
    assert.equal(res.status, 409);
    assert.equal((await res.json()).error, 'unavailable');
  });

  it('rejects an unknown listing', async () => {
    assert.equal((await offer('nie-istnieje', 'jan3@example.com')).status, 409);
  });
});
