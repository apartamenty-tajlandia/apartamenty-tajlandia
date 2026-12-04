import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { inquirySchema } from '../src/validation/inquiry.js';
import { futureDate, startTestServer, withCaptcha } from './helpers.js';

describe('POST /api/inquiries', () => {
  let api;
  const notified = [];

  before(async () => {
    api = await startTestServer({
      notifier: { channels: ['test'], notifyInquiry: async (inquiry) => notified.push(inquiry) },
    });
  });

  after(() => api.stop());

  const post = async (body) =>
    api.request('/api/inquiries', { method: 'POST', body: await withCaptcha(api, body) });

  it('stores a valid offer inquiry and sends a notification', async () => {
    const res = await post({
      type: 'offer',
      name: 'John Smith',
      email: 'john@example.com',
      country: 'United Kingdom',
      apartmentSlug: 'kata-ocean-residence-2br',
      bedrooms: '3',
      priceLimit: 1000,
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
    assert.equal(stored.bedrooms, undefined);
    assert.equal(stored.priceLimit, undefined);
    assert.equal(notified.length, 1);
  });

  it('rejects the same inquiry submitted twice', async () => {
    const body = {
      type: 'contact',
      name: 'Anna',
      email: 'anna@example.com',
      message: 'Dzień dobry, mam pytanie.',
      bedrooms: '2',
      priceLimit: 250000,
    };
    assert.equal((await post(body)).status, 201);
    const stored = await api.db.collection('inquiries').findOne({ email: 'anna@example.com' });
    assert.equal(stored.bedrooms, '2');
    assert.equal(stored.priceLimit, 250000);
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

  const offer = async (apartmentSlug, email) =>
    api.request('/api/inquiries', {
      method: 'POST',
      body: await withCaptcha(api, {
        type: 'offer',
        name: 'Jan Kowalski',
        email,
        apartmentSlug,
        interest: 'info',
      }),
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

describe('inquiry captcha', () => {
  let api;

  before(async () => {
    api = await startTestServer();
  });

  after(() => api.stop());

  it('rejects an inquiry without the picture code', async () => {
    const res = await api.request('/api/inquiries', {
      method: 'POST',
      body: {
        type: 'contact',
        name: 'Bot',
        email: 'bot2@example.com',
        message: 'Wiadomość bez kodu z obrazka.',
      },
    });
    assert.equal(res.status, 400);
  });

  it('rejects a wrong code and does not accept the same picture twice', async () => {
    const issued = await (await api.request('/api/inquiries/captcha')).json();
    const wrong = await api.request('/api/inquiries', {
      method: 'POST',
      body: {
        type: 'contact',
        name: 'Ewa',
        email: 'captcha@example.com',
        message: 'Próba ze złym kodem.',
        captchaId: issued.id,
        captchaAnswer: 'ZZZZZ',
      },
    });
    assert.equal(wrong.status, 400);
    assert.equal((await wrong.json()).error, 'captcha');

    const reused = await api.request('/api/inquiries', {
      method: 'POST',
      body: {
        type: 'contact',
        name: 'Ewa',
        email: 'captcha@example.com',
        message: 'Próba z użyciem tego samego obrazka.',
        captchaId: issued.id,
        captchaAnswer: 'AAAAA',
      },
    });
    assert.equal(reused.status, 400);
    assert.equal((await reused.json()).error, 'captcha');
  });
});

describe('inquiry budget', () => {
  const base = {
    type: 'contact',
    name: 'Anna',
    email: 'anna@example.com',
    message: 'Szukam mieszkania.',
    captchaId: 'a'.repeat(32),
    captchaAnswer: 'ABCD',
  };

  it('accepts a bedroom choice and a price limit', () => {
    const parsed = inquirySchema.safeParse({ ...base, bedrooms: 'penthouse', priceLimit: 180000 });
    assert.equal(parsed.success, true);
  });

  it('rejects a zero price and an unknown bedroom count', () => {
    assert.equal(inquirySchema.safeParse({ ...base, priceLimit: 0 }).success, false);
    assert.equal(inquirySchema.safeParse({ ...base, bedrooms: 'studio' }).success, false);
  });
});
