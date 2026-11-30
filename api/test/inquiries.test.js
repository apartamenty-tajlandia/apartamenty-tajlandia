import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';

const silentStore = {
  saved: [],
  async save(inquiry) {
    this.saved.push(inquiry);
    return { id: `test-${this.saved.length}`, ...inquiry };
  },
};

function futureDate(daysAhead) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysAhead);
  return date.toISOString().slice(0, 10);
}

describe('POST /api/inquiries', () => {
  let server;
  let baseUrl;

  before(async () => {
    server = createApp({ inquiryStore: silentStore }).listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(() => server.close());

  const post = (body) =>
    fetch(`${baseUrl}/api/inquiries`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

  it('accepts a valid booking inquiry', async () => {
    const res = await post({
      type: 'booking',
      name: 'Jan Kowalski',
      email: 'jan@example.com',
      apartmentSlug: 'willa-kata-sunset',
      checkIn: futureDate(10),
      checkOut: futureDate(15),
      guests: 2,
    });
    assert.equal(res.status, 201);
    assert.equal((await res.json()).ok, true);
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

  it('rejects a booking without dates', async () => {
    const res = await post({
      type: 'booking',
      name: 'Jan',
      email: 'jan2@example.com',
      apartmentSlug: 'x',
      guests: 2,
    });
    assert.equal(res.status, 400);
    const json = await res.json();
    assert.ok(json.fields.includes('checkIn'));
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
      message: 'Kolejne pytanie o termin.',
    });
    assert.equal(res.status, 429);
  });
});
