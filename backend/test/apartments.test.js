import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { startTestServer } from './helpers.js';

describe('public catalogue API', () => {
  let api;

  before(async () => {
    api = await startTestServer();
  });

  after(() => api.stop());

  const getJson = async (path) => {
    const res = await api.request(path);
    assert.equal(res.status, 200, path);
    return res.json();
  };

  it('filters by city, type, ownership, status, bedrooms and price', async () => {
    const kamala = await getJson('/api/apartments?district=Kamala');
    assert.deepEqual(kamala.items.map((item) => item.slug), ['kamala-palms-pool-villa']);

    const villas = await getJson('/api/apartments?city=phuket&type=villa');
    assert.deepEqual(villas.items.map((item) => item.slug), ['kamala-palms-pool-villa']);
    assert.equal(villas.items[0].images.length, 1);
    assert.equal(villas.items[0].description, undefined);

    const freehold = await getJson('/api/apartments?ownership=foreign-freehold&status=off-plan');
    assert.equal(freehold.total, 2);
    assert.ok(freehold.items.every((item) => item.completionDate));

    const budget = await getJson('/api/apartments?minPrice=200000&maxPrice=350000&bedrooms=2');
    assert.deepEqual(
      budget.items.map((item) => item.slug).sort(),
      ['chaweng-hillside-2br', 'kata-ocean-residence-2br', 'nimman-garden-house'],
    );
  });

  it('lists the unit types of one project', async () => {
    const project = await getJson('/api/apartments?project=Kata%20Ocean%20Residence&sort=price-asc');
    assert.deepEqual(project.items.map((item) => item.slug), ['kata-ocean-residence-2br']);

    const none = await getJson('/api/apartments?project=Nie%20ma%20takiej');
    assert.equal(none.total, 0);

    const plan = await api.db
      .collection('apartments')
      .find({ published: true, project: 'Kata Ocean Residence' })
      .sort({ price: 1, _id: 1 })
      .explain('queryPlanner');
    assert.match(JSON.stringify(plan.queryPlanner.winningPlan), /pub_project_price/);
  });

  it('sorts and paginates', async () => {
    const first = await getJson('/api/apartments?limit=3&sort=price-asc');
    const second = await getJson('/api/apartments?limit=3&sort=price-asc&page=2');
    assert.equal(first.total, 8);
    assert.equal(first.items.length, 3);
    assert.equal(first.items[0].price, 129_000);
    assert.ok(first.items[2].price <= second.items[0].price);

    const byYield = await getJson('/api/apartments?sort=yield&limit=1');
    assert.equal(byYield.items[0].slug, 'kamala-palms-pool-villa');
  });

  it('rejects invalid filters', async () => {
    assert.equal((await api.request('/api/apartments?bedrooms=abc')).status, 400);
    assert.equal((await api.request('/api/apartments?type=castle')).status, 400);
    assert.equal((await api.request('/api/apartments?minPrice=500&maxPrice=100')).status, 400);
  });

  it('returns featured, cities with counts and details', async () => {
    const featured = await getJson('/api/apartments/featured?limit=2');
    assert.equal(featured.length, 2);
    assert.ok(featured.every((apartment) => apartment.featured));

    const cities = await getJson('/api/cities');
    assert.equal(cities.length, 5);
    assert.equal(cities.find((city) => city.id === 'phuket').apartmentCount, 2);

    const detail = await getJson('/api/apartments/kata-ocean-residence-2br');
    assert.equal(detail.cityName, 'Phuket');
    assert.equal(detail.pricePerM2, Math.round(285_000 / 86));
    assert.ok(detail.description[0].zh);
    assert.equal(detail.version, undefined);

    assert.equal((await api.request('/api/apartments/nie-ma-takiego')).status, 404);
  });

  it('uses an index for filtered searches instead of a collection scan', async () => {
    const plan = await api.db
      .collection('apartments')
      .find({ published: true, city: 'krabi' })
      .sort({ price: 1, _id: 1 })
      .explain('queryPlanner');
    assert.doesNotMatch(JSON.stringify(plan.queryPlanner.winningPlan), /COLLSCAN/);
  });
});
