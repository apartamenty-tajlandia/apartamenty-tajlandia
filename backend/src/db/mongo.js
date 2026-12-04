import { MongoClient } from 'mongodb';

export async function connectMongo(uri, dbName) {
  if (!uri) {
    throw new Error('Brak zmiennej MONGODB_URI (adres bazy MongoDB, np. z MongoDB Atlas).');
  }
  const client = new MongoClient(uri, { maxPoolSize: 10, serverSelectionTimeoutMS: 15_000 });
  await client.connect();
  const db = client.db(dbName);
  await ensureIndexes(db);
  return { client, db };
}

/**
 * Every public query starts with `published` (+ `city`, `propertyType` or `project`), then sorts; one index
 * per common combination keeps filtering, sorting and counting inside the index instead of
 * scanning the collection. Low-selectivity filters (ownership, status) are applied on top.
 */
export async function ensureIndexes(db) {
  await Promise.all([
    db.collection('apartments').createIndexes([
      { key: { slug: 1 }, name: 'slug_unique', unique: true },
      { key: { published: 1, featured: -1, createdAt: -1 }, name: 'pub_recommended' },
      { key: { published: 1, price: 1 }, name: 'pub_price' },
      { key: { published: 1, createdAt: -1 }, name: 'pub_newest' },
      { key: { published: 1, projectedYieldPct: -1 }, name: 'pub_yield' },
      { key: { published: 1, city: 1, featured: -1, createdAt: -1 }, name: 'pub_city_recommended' },
      { key: { published: 1, city: 1, price: 1 }, name: 'pub_city_price' },
      { key: { published: 1, district: 1, featured: -1, createdAt: -1 }, name: 'pub_district_recommended' },
      { key: { published: 1, propertyType: 1, price: 1 }, name: 'pub_type_price' },
      { key: { published: 1, project: 1, price: 1 }, name: 'pub_project_price' },
      { key: { updatedAt: -1 }, name: 'updated' },
    ]),
    db.collection('articles').createIndexes([
      { key: { slug: 1 }, name: 'slug_unique', unique: true },
      { key: { published: 1, publishedAt: -1, _id: -1 }, name: 'pub_newest' },
      { key: { published: 1, category: 1, publishedAt: -1, _id: -1 }, name: 'pub_category_newest' },
      { key: { updatedAt: -1 }, name: 'updated' },
    ]),
    db.collection('cities').createIndexes([{ key: { sortOrder: 1 }, name: 'sort_order' }]),
    db.collection('visit_counters').createIndexes([
      { key: { kind: 1, slug: 1 }, name: 'kind_slug', unique: true },
    ]),
    db.collection('inquiries').createIndexes([
      { key: { createdAt: -1 }, name: 'created' },
      { key: { status: 1, createdAt: -1 }, name: 'status_created' },
    ]),
    db.collection('mail_messages').createIndexes([
      {
        key: { zohoMessageId: 1 },
        name: 'zoho_message',
        unique: true,
        partialFilterExpression: { zohoMessageId: { $type: 'string' } },
      },
      { key: { folderType: 1, occurredAt: -1, _id: -1 }, name: 'folder_newest' },
      { key: { occurredAt: -1, _id: -1 }, name: 'newest' },
      {
        key: { occurredAt: -1 },
        name: 'needs_body',
        partialFilterExpression: { bodyStored: false },
      },
    ]),
    db.collection('mail_folders').createIndexes([
      { key: { folderId: 1 }, name: 'folder_id', unique: true },
      { key: { syncedAt: 1 }, name: 'synced' },
    ]),
    db.collection('mail_templates').createIndexes([
      { key: { name: 1 }, name: 'template_name', unique: true },
    ]),
  ]);
}
