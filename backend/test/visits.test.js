import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { ADMIN_PASSWORD, startTestServer } from './helpers.js';

describe('visit counters', () => {
  let api;
  let token;

  before(async () => {
    api = await startTestServer();
    const login = await api.request('/api/admin/login', {
      method: 'POST',
      body: { password: ADMIN_PASSWORD },
    });
    ({ token } = await login.json());
  });

  after(() => api.stop());

  it('counts a site visit and an offer visit, and hides the numbers from guests', async () => {
    assert.equal((await api.request('/api/admin/visits')).status, 401);
    assert.equal(
      (await api.request('/api/visits', { method: 'POST', body: { kind: 'site' } })).status,
      204,
    );
    assert.equal(
      (
        await api.request('/api/visits', {
          method: 'POST',
          body: { kind: 'apartment', slug: 'kata-ocean-residence-2br' },
        })
      ).status,
      204,
    );
    assert.equal(
      (await api.request('/api/visits', { method: 'POST', body: { kind: 'apartment', slug: 'nie-ma' } }))
        .status,
      404,
    );

    const counts = await (await api.request('/api/admin/visits', { token })).json();
    assert.equal(counts.site, 1);
    assert.equal(counts.apartments['kata-ocean-residence-2br'], 1);
    assert.equal(counts.apartments['nie-ma'], undefined);
  });
});
