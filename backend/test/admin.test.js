import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { ADMIN_PASSWORD, startTestServer, withCaptcha } from './helpers.js';

describe('admin API', () => {
  let api;
  let token;

  before(async () => {
    api = await startTestServer();
  });

  after(() => api.stop());

  const login = (password) =>
    api.request('/api/admin/login', { method: 'POST', body: { password } });

  it('rejects requests without a valid token', async () => {
    assert.equal((await api.request('/api/admin/apartments')).status, 401);
    assert.equal((await api.request('/api/admin/apartments', { token: 'x.y' })).status, 401);
  });

  it('logs in with the admin password', async () => {
    assert.equal((await login('zle-haslo')).status, 401);
    const res = await login(ADMIN_PASSWORD);
    assert.equal(res.status, 200);
    ({ token } = await res.json());
    assert.equal((await api.request('/api/admin/session', { token })).status, 200);
  });

  it('creates, updates with a version lock and deletes an apartment', async () => {
    const base = await (await api.request('/api/apartments/kata-ocean-residence-2br')).json();
    const { id: _id, cityName: _cityName, pricePerM2: _pricePerM2, ...input } = base;
    const draft = { ...input, slug: 'nowy-apartament', title: 'Nowy apartament', published: true };

    const created = await api.request('/api/admin/apartments', { method: 'POST', body: draft, token });
    assert.equal(created.status, 201);
    const apartment = await created.json();
    assert.equal(apartment.version, 1);

    const duplicate = await api.request('/api/admin/apartments', { method: 'POST', body: draft, token });
    assert.equal(duplicate.status, 409);
    assert.equal((await duplicate.json()).error, 'slug_taken');

    let cities = await (await api.request('/api/cities')).json();
    assert.equal(cities.find((city) => city.id === 'phuket').apartmentCount, 3);

    const path = `/api/admin/apartments/${apartment.id}`;
    const moved = { ...draft, city: 'krabi', version: 1 };
    const updated = await api.request(path, { method: 'PUT', body: moved, token });
    assert.equal(updated.status, 200);
    assert.equal((await updated.json()).cityName, 'Krabi');

    const stale = await api.request(path, { method: 'PUT', body: moved, token });
    assert.equal(stale.status, 409);
    assert.equal((await stale.json()).error, 'version_conflict');

    cities = await (await api.request('/api/cities')).json();
    assert.equal(cities.find((city) => city.id === 'phuket').apartmentCount, 2);
    assert.equal(cities.find((city) => city.id === 'krabi').apartmentCount, 3);

    assert.equal((await api.request(path, { method: 'DELETE', token })).status, 200);
    assert.equal((await api.request(path, { token })).status, 404);
  });

  it('validates apartment input', async () => {
    const res = await api.request('/api/admin/apartments', {
      method: 'POST',
      body: { slug: 'Zły Slug' },
      token,
    });
    assert.equal(res.status, 400);

    const base = await (await api.request('/api/apartments/kata-ocean-residence-2br')).json();
    const { id: _id, cityName: _c, pricePerM2: _p, ...input } = base;
    const offPlanWithoutDate = await api.request('/api/admin/apartments', {
      method: 'POST',
      body: {
        ...input,
        slug: 'bez-terminu',
        published: true,
        status: 'off-plan',
        completionDate: null,
      },
      token,
    });
    assert.equal(offPlanWithoutDate.status, 400);
    assert.ok((await offPlanWithoutDate.json()).fields.includes('completionDate'));
  });

  it('lists inquiries and changes their status', async () => {
    await api.request('/api/inquiries', {
      method: 'POST',
      body: await withCaptcha(api, {
        type: 'contact',
        name: 'Anna',
        email: 'anna@example.com',
        message: 'Pytanie o luty.',
      }),
    });
    const list = await (await api.request('/api/admin/inquiries?status=new', { token })).json();
    assert.equal(list.total, 1);

    const res = await api.request(`/api/admin/inquiries/${list.items[0].id}`, {
      method: 'PATCH',
      body: { status: 'answered' },
      token,
    });
    assert.equal(res.status, 200);
    const remaining = await (await api.request('/api/admin/inquiries?status=new', { token })).json();
    assert.equal(remaining.total, 0);
  });

  it('locks the login after repeated wrong passwords', async () => {
    const statuses = [];
    for (let attempt = 0; attempt < 6; attempt++) {
      statuses.push((await login('zle-haslo')).status);
    }
    assert.equal(statuses.at(-1), 429);
  });
});
