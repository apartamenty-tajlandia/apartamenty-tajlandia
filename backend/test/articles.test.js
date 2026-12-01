import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { ADMIN_PASSWORD, startTestServer } from './helpers.js';

describe('blog API', () => {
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

  const getJson = async (path) => {
    const res = await api.request(path);
    assert.equal(res.status, 200, path);
    return res.json();
  };

  it('lists published articles newest first, without the body', async () => {
    const page = await getJson('/api/articles?limit=4');
    assert.equal(page.total, 6);
    assert.equal(page.items.length, 4);
    assert.equal(page.items[0].slug, 'karon-i-kata-okolica');
    assert.ok(page.items[0].publishedAt >= page.items[1].publishedAt);
    assert.equal(page.items[0].body, undefined);
    assert.ok(page.items[0].readMinutes >= 1);

    const buying = await getJson('/api/articles?category=buying');
    assert.equal(buying.total, 2);
    assert.ok(buying.items.every((item) => item.category === 'buying'));

    assert.equal((await api.request('/api/articles?category=castles')).status, 400);
  });

  it('returns one article with its body and hides admin fields', async () => {
    const article = await getJson('/api/articles/freehold-czy-leasehold');
    assert.ok(article.body.pl.includes('## '));
    assert.ok(article.body.en);
    assert.equal(article.version, undefined);
    assert.equal(article.published, undefined);

    assert.equal((await api.request('/api/articles/nie-ma-takiego')).status, 404);
  });

  it('uses an index for the category list instead of a collection scan', async () => {
    const plan = await api.db
      .collection('articles')
      .find({ published: true, category: 'phuket' })
      .sort({ publishedAt: -1, _id: -1 })
      .explain('queryPlanner');
    const winning = JSON.stringify(plan.queryPlanner.winningPlan);
    assert.match(winning, /pub_category_newest/);
    assert.doesNotMatch(winning, /SORT"/);
  });

  it('creates, updates with a version lock, hides drafts and deletes an article', async () => {
    const base = await getJson('/api/articles/freehold-czy-leasehold');
    const { id: _id, readMinutes: _r, ...input } = base;
    const draft = { ...input, slug: 'nowy-artykul', published: false };

    assert.equal((await api.request('/api/admin/articles', { method: 'POST', body: draft })).status, 401);

    const created = await api.request('/api/admin/articles', { method: 'POST', body: draft, token });
    assert.equal(created.status, 201);
    const article = await created.json();
    assert.equal(article.version, 1);
    assert.equal((await api.request('/api/articles/nowy-artykul')).status, 404);

    const duplicate = await api.request('/api/admin/articles', { method: 'POST', body: draft, token });
    assert.equal((await duplicate.json()).error, 'slug_taken');

    const path = `/api/admin/articles/${article.id}`;
    const publish = { ...draft, published: true, version: 1 };
    assert.equal((await api.request(path, { method: 'PUT', body: publish, token })).status, 200);
    assert.equal((await api.request('/api/articles/nowy-artykul')).status, 200);

    const stale = await api.request(path, { method: 'PUT', body: publish, token });
    assert.equal(stale.status, 409);
    assert.equal((await stale.json()).error, 'version_conflict');

    const search = await (await api.request('/api/admin/articles?q=nowy', { token })).json();
    assert.deepEqual(search.items.map((item) => item.slug), ['nowy-artykul']);

    assert.equal((await api.request(path, { method: 'DELETE', token })).status, 200);
    assert.equal((await api.request(path, { token })).status, 404);
  });

  it('validates article input', async () => {
    const base = await getJson('/api/articles/freehold-czy-leasehold');
    const { id: _id, readMinutes: _r, ...input } = base;
    const post = (body) => api.request('/api/admin/articles', { method: 'POST', body, token });

    const badCover = await post({ ...input, slug: 'zla-okladka', coverImage: '/media/../x.webp' });
    assert.equal(badCover.status, 400);
    assert.ok((await badCover.json()).fields.includes('coverImage'));

    const noEnglish = await post({ ...input, slug: 'bez-en', title: { pl: 'Tytuł', en: '' } });
    assert.equal(noEnglish.status, 400);
  });
});
