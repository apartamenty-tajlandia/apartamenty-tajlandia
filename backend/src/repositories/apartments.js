import { ObjectId } from 'mongodb';

const SORT_SPECS = {
  recommended: { featured: -1, createdAt: -1, _id: 1 },
  'price-asc': { price: 1, _id: 1 },
  'price-desc': { price: -1, _id: 1 },
  newest: { createdAt: -1, _id: 1 },
  yield: { projectedYieldPct: -1, _id: 1 },
};

/** Fields the list cards need; full descriptions load only on the detail page. */
const SUMMARY_PROJECTION = {
  slug: 1,
  title: 1,
  city: 1,
  cityName: 1,
  district: 1,
  headline: 1,
  propertyType: 1,
  ownership: 1,
  status: 1,
  completionDate: 1,
  bedrooms: 1,
  bathrooms: 1,
  areaM2: 1,
  price: 1,
  pricePerM2: 1,
  projectedYieldPct: 1,
  guaranteedReturnPct: 1,
  featured: 1,
  createdAt: 1,
  images: { $slice: 1 },
};

const QUERY_TIMEOUT_MS = 5_000;

export class ConflictError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

export function createApartmentRepository(db) {
  const apartments = db.collection('apartments');
  const cities = db.collection('cities');

  async function refreshCityCounts(cityIds) {
    const unique = [...new Set(cityIds.filter(Boolean))];
    await Promise.all(
      unique.map(async (city) => {
        const apartmentCount = await apartments.countDocuments(
          { published: true, city },
          { maxTimeMS: QUERY_TIMEOUT_MS },
        );
        await cities.updateOne({ _id: city }, { $set: { apartmentCount } });
      }),
    );
  }

  async function cityName(city) {
    const found = await cities.findOne({ _id: city }, { projection: { name: 1 } });
    if (!found) {
      throw new ConflictError('unknown_city');
    }
    return found.name;
  }

  return {
    async search({ city, type, ownership, status, minPrice, maxPrice, bedrooms, project, sort, page, limit }) {
      const query = { published: true };
      if (project) query.project = project;
      if (city) query.city = city;
      if (type) query.propertyType = type;
      if (ownership) query.ownership = ownership;
      if (status) query.status = status;
      if (bedrooms) query.bedrooms = { $gte: bedrooms };
      if (minPrice || maxPrice) {
        query.price = { ...(minPrice && { $gte: minPrice }), ...(maxPrice && { $lte: maxPrice }) };
      }
      const [docs, total] = await Promise.all([
        apartments
          .find(query, { projection: SUMMARY_PROJECTION, maxTimeMS: QUERY_TIMEOUT_MS })
          .sort(SORT_SPECS[sort])
          .skip((page - 1) * limit)
          .limit(limit)
          .toArray(),
        apartments.countDocuments(query, { maxTimeMS: QUERY_TIMEOUT_MS }),
      ]);
      return { items: docs.map(toPublic), total, page, limit };
    },

    async featured(limit) {
      const docs = await apartments
        .find(
          { published: true, featured: true },
          { projection: SUMMARY_PROJECTION, maxTimeMS: QUERY_TIMEOUT_MS },
        )
        .sort({ createdAt: -1, _id: 1 })
        .limit(limit)
        .toArray();
      return docs.map(toPublic);
    },

    async bySlug(slug) {
      const doc = await apartments.findOne({ slug, published: true });
      return doc ? toPublic(doc) : null;
    },

    async isPublished(slug) {
      const doc = await apartments.findOne({ slug, published: true }, { projection: { _id: 1 } });
      return Boolean(doc);
    },

    async adminList({ q, page, limit }) {
      const prefix = q
        ?.toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9-]+/g, '-');
      // Prefix match on `slug` stays on the unique slug index.
      const query = prefix ? { slug: { $regex: `^${escapeRegex(prefix)}` } } : {};
      const [docs, total] = await Promise.all([
        apartments
          .find(query, {
            projection: { ...SUMMARY_PROJECTION, published: 1, updatedAt: 1, version: 1 },
            maxTimeMS: QUERY_TIMEOUT_MS,
          })
          .sort(prefix ? { slug: 1 } : { updatedAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .toArray(),
        apartments.countDocuments(query, { maxTimeMS: QUERY_TIMEOUT_MS }),
      ]);
      return { items: docs.map(toAdmin), total, page, limit };
    },

    async adminGet(id) {
      const doc = await apartments.findOne({ _id: new ObjectId(id) });
      return doc ? toAdmin(doc) : null;
    },

    async create(input) {
      const now = new Date();
      const doc = {
        ...normalize(input),
        cityName: await cityName(input.city),
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      try {
        const { insertedId } = await apartments.insertOne(doc);
        await refreshCityCounts([doc.city]);
        return toAdmin({ ...doc, _id: insertedId });
      } catch (err) {
        throw mapDuplicateSlug(err);
      }
    },

    /** Optimistic lock: the update applies only if nobody saved a newer version in between. */
    async update(id, { version, ...input }) {
      const _id = new ObjectId(id);
      const previous = await apartments.findOne({ _id }, { projection: { city: 1 } });
      if (!previous) return null;
      const changes = {
        ...normalize(input),
        cityName: await cityName(input.city),
        updatedAt: new Date(),
      };
      let updated;
      try {
        updated = await apartments.findOneAndUpdate(
          { _id, version },
          { $set: changes, $inc: { version: 1 } },
          { returnDocument: 'after' },
        );
      } catch (err) {
        throw mapDuplicateSlug(err);
      }
      if (!updated) {
        throw new ConflictError('version_conflict');
      }
      await refreshCityCounts([previous.city, updated.city]);
      return toAdmin(updated);
    },

    async remove(id) {
      const removed = await apartments.findOneAndDelete({ _id: new ObjectId(id) });
      if (!removed) return false;
      await refreshCityCounts([removed.city]);
      return true;
    },

    refreshCityCounts,
  };
}

export function createCityRepository(db) {
  const cities = db.collection('cities');
  return {
    async list() {
      const docs = await cities.find({}, { maxTimeMS: QUERY_TIMEOUT_MS }).sort({ sortOrder: 1 }).toArray();
      return docs.map(({ _id, sortOrder: _sortOrder, ...city }) => ({
        id: _id,
        ...city,
        apartmentCount: city.apartmentCount ?? 0,
      }));
    },
  };
}

/** `pricePerM2` is stored so it can be shown on cards without recomputing per request. */
export function normalize(input) {
  return {
    ...input,
    amenities: [...new Set(input.amenities)],
    pricePerM2: Math.round(input.price / input.areaM2),
    completionDate: input.status === 'off-plan' ? input.completionDate : null,
    guaranteedReturnYears: input.guaranteedReturnPct === null ? null : input.guaranteedReturnYears,
  };
}

function toPublic({ _id, published: _p, version: _v, createdAt: _c, updatedAt: _u, ...rest }) {
  return { id: _id.toHexString(), ...rest };
}

function toAdmin({ _id, ...rest }) {
  return { id: _id.toHexString(), ...rest };
}

function mapDuplicateSlug(err) {
  return err?.code === 11000 ? new ConflictError('slug_taken') : err;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
