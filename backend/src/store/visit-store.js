const QUERY_TIMEOUT_MS = 5_000;
const COUNTER_LIMIT = 500;

export function createVisitStore(db) {
  const counters = db.collection('visit_counters');
  return {
    async increment(kind, slug = '') {
      await counters.updateOne({ kind, slug }, { $inc: { count: 1 } }, { upsert: true });
    },

    async counts() {
      const docs = await counters
        .find(
          { kind: { $in: ['site', 'apartment'] } },
          { projection: { _id: 0, kind: 1, slug: 1, count: 1 }, maxTimeMS: QUERY_TIMEOUT_MS },
        )
        .limit(COUNTER_LIMIT)
        .toArray();
      let site = 0;
      const apartments = {};
      for (const doc of docs) {
        if (doc.kind === 'site') site = doc.count;
        else if (doc.kind === 'apartment' && doc.slug) apartments[doc.slug] = doc.count;
      }
      return { site, apartments };
    },
  };
}
