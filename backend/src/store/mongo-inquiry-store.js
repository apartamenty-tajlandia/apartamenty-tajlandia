import { ObjectId } from 'mongodb';

const QUERY_TIMEOUT_MS = 5_000;

export function createMongoInquiryStore(db) {
  const inquiries = db.collection('inquiries');
  return {
    async save(inquiry) {
      const record = { ...inquiry, status: 'new', createdAt: new Date() };
      const { insertedId } = await inquiries.insertOne(record);
      return toRecord({ ...record, _id: insertedId });
    },

    async list({ status, page, limit }) {
      const query = status ? { status } : {};
      const [docs, total] = await Promise.all([
        inquiries
          .find(query, { maxTimeMS: QUERY_TIMEOUT_MS })
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .toArray(),
        inquiries.countDocuments(query, { maxTimeMS: QUERY_TIMEOUT_MS }),
      ]);
      return { items: docs.map(toRecord), total, page, limit };
    },

    async setStatus(id, status) {
      const updated = await inquiries.findOneAndUpdate(
        { _id: new ObjectId(id) },
        { $set: { status, updatedAt: new Date() } },
        { returnDocument: 'after' },
      );
      return updated ? toRecord(updated) : null;
    },
  };
}

function toRecord({ _id, ...rest }) {
  return { id: _id.toHexString(), ...rest };
}
