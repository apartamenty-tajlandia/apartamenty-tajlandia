import { ObjectId } from 'mongodb';
import { cleanMailAddress } from './html.js';
import { DEFAULT_MAIL_LAYOUT, MAIL_LAYOUT_ID } from './layout.js';
import { QUERY_TIMEOUT_MS } from '../repositories/common.js';

const TEMPLATE_LIMIT = 20;
const TEMPLATE_LIST = { name: 1, fileName: 1, contentType: 1, size: 1 };

const LIST_PROJECTION = {
  folderType: 1,
  folderName: 1,
  direction: 1,
  from: 1,
  to: 1,
  subject: 1,
  snippet: 1,
  unread: 1,
  important: 1,
  hasAttachment: 1,
  occurredAt: 1,
  bodyStored: 1,
};

const NEWEST = { occurredAt: -1, _id: -1 };

/** Copies of the info@ mailbox. Reads stay on the indexes, never a full collection walk. */
export function createMailRepository(db) {
  const messages = db.collection('mail_messages');
  const folders = db.collection('mail_folders');
  const templates = db.collection('mail_templates');
  const layouts = db.collection('mail_layout');

  return {
    async saveFolders(incoming) {
      const now = new Date();
      if (incoming.length) {
        await folders.bulkWrite(
          incoming.map((folder) => ({
            updateOne: {
              filter: { folderId: folder.folderId },
              update: {
                $set: {
                  folderName: folder.folderName,
                  folderType: folder.folderType,
                  updatedAt: now,
                },
                $setOnInsert: { backfillStart: 51, backfillDone: false, syncedAt: new Date(0) },
              },
              upsert: true,
            },
          })),
        );
      }
      return folders.find({}, { sort: { folderType: 1 }, maxTimeMS: QUERY_TIMEOUT_MS }).toArray();
    },

    async touchFolder(folderId, { backfillStart, backfillDone }) {
      await folders.updateOne(
        { folderId },
        { $set: { backfillStart, backfillDone, syncedAt: new Date() } },
      );
    },

    async knownIds(ids) {
      if (!ids.length) return new Set();
      const docs = await messages
        .find(
          { zohoMessageId: { $in: ids } },
          { projection: { zohoMessageId: 1 }, maxTimeMS: QUERY_TIMEOUT_MS },
        )
        .toArray();
      return new Set(docs.map((doc) => doc.zohoMessageId));
    },

    /** Header upsert. A later sync must not wipe a body that is already stored. */
    async upsertHeaders(headers, folder) {
      if (!headers.length) return;
      const now = new Date();
      await messages.bulkWrite(
        headers.map((header) => ({
          updateOne: {
            filter: { zohoMessageId: header.zohoMessageId },
            update: {
              $set: headerFields(header, folder, now),
              $setOnInsert: {
                text: '',
                html: '',
                bodyStored: false,
                createdAt: now,
              },
            },
            upsert: true,
          },
        })),
      );
    },

    async pendingBodies(limit) {
      return messages
        .find(
          { bodyStored: false, zohoMessageId: { $type: 'string' }, zohoFolderId: { $type: 'string' } },
          {
            projection: { zohoMessageId: 1, zohoFolderId: 1 },
            sort: { occurredAt: -1 },
            limit,
            maxTimeMS: QUERY_TIMEOUT_MS,
          },
        )
        .toArray();
    },

    async saveBody(zohoMessageId, { text, html, snippet }) {
      await messages.updateOne(
        { zohoMessageId },
        { $set: { text, html, snippet, bodyStored: true, updatedAt: new Date() } },
      );
    },

    async insertCopy(copy) {
      const now = new Date();
      if (copy.zohoMessageId) {
        await messages.updateOne(
          { zohoMessageId: copy.zohoMessageId },
          {
            $set: { ...copy, bodyStored: true, updatedAt: now },
            $setOnInsert: { createdAt: now },
          },
          { upsert: true },
        );
        return;
      }
      await messages.insertOne({ ...copy, bodyStored: true, createdAt: now, updatedAt: now });
    },

    async listFolders() {
      const docs = await folders
        .find({}, { projection: { folderId: 1, folderName: 1, folderType: 1 }, sort: { folderType: 1 }, maxTimeMS: QUERY_TIMEOUT_MS })
        .toArray();
      return docs.map(({ _id, ...folder }) => ({ id: _id.toHexString(), ...folder }));
    },

    async list({ folderType, page, limit }) {
      const query = folderType ? { folderType } : {};
      const [docs, total] = await Promise.all([
        messages
          .find(query, { projection: LIST_PROJECTION, maxTimeMS: QUERY_TIMEOUT_MS })
          .sort(NEWEST)
          .skip((page - 1) * limit)
          .limit(limit)
          .toArray(),
        messages.countDocuments(query, { maxTimeMS: QUERY_TIMEOUT_MS }),
      ]);
      return { items: docs.map(toMessage), total, page, limit };
    },

    async get(id) {
      if (!ObjectId.isValid(id)) return null;
      const doc = await messages.findOne({ _id: new ObjectId(id) }, { maxTimeMS: QUERY_TIMEOUT_MS });
      return doc ? toMessage(doc) : null;
    },

    async placeMessage(id, change) {
      if (!ObjectId.isValid(id)) return false;
      const $set = { updatedAt: new Date() };
      if (change.folderType) {
        $set.folderType = change.folderType;
        $set.folderName = change.folderName || change.folderType;
        $set.direction =
          change.folderType === 'Sent' || change.folderType === 'Drafts' || change.folderType === 'Outbox'
            ? 'out'
            : 'in';
        if (change.zohoFolderId) $set.zohoFolderId = change.zohoFolderId;
      }
      if (typeof change.important === 'boolean') $set.important = change.important;
      const result = await messages.updateOne({ _id: new ObjectId(id) }, { $set });
      return result.matchedCount === 1;
    },

    async getStored(id) {
      if (!ObjectId.isValid(id)) return null;
      return messages.findOne({ _id: new ObjectId(id) }, { maxTimeMS: QUERY_TIMEOUT_MS });
    },

    async listTemplates() {
      const docs = await templates
        .find({}, { projection: TEMPLATE_LIST, maxTimeMS: QUERY_TIMEOUT_MS })
        .sort({ name: 1 })
        .limit(TEMPLATE_LIMIT)
        .toArray();
      return docs.map(toTemplate);
    },

    async templateFiles(ids) {
      if (!ids.length) return [];
      const docs = await templates
        .find(
          { _id: { $in: ids.map((id) => new ObjectId(id)) } },
          { projection: { fileName: 1, data: 1 }, maxTimeMS: QUERY_TIMEOUT_MS },
        )
        .toArray();
      return docs.map((doc) => ({ fileName: doc.fileName, data: asBuffer(doc.data) }));
    },

    async saveTemplate({ name, fileName, contentType, data }) {
      const count = await templates.countDocuments({}, { limit: TEMPLATE_LIMIT, maxTimeMS: QUERY_TIMEOUT_MS });
      if (count >= TEMPLATE_LIMIT) return { error: 'mail_template_limit' };
      try {
        const inserted = await templates.insertOne({
          name,
          fileName,
          contentType,
          size: data.length,
          data,
          createdAt: new Date(),
        });
        return { id: inserted.insertedId.toHexString(), name, fileName, contentType, size: data.length };
      } catch (err) {
        if (err?.code === 11000) return { error: 'mail_template_exists' };
        throw err;
      }
    },

    async removeTemplate(id) {
      if (!ObjectId.isValid(id)) return false;
      const result = await templates.deleteOne({ _id: new ObjectId(id) });
      return result.deletedCount === 1;
    },

    async layout() {
      const found = await layouts.findOne(
        { _id: MAIL_LAYOUT_ID },
        { projection: { _id: 0 }, maxTimeMS: QUERY_TIMEOUT_MS },
      );
      if (found) return toLayout(found);
      await layouts.updateOne(
        { _id: MAIL_LAYOUT_ID },
        { $setOnInsert: { ...DEFAULT_MAIL_LAYOUT, updatedAt: new Date() } },
        { upsert: true },
      );
      return { ...DEFAULT_MAIL_LAYOUT };
    },

    async saveLayout(input) {
      await layouts.updateOne(
        { _id: MAIL_LAYOUT_ID },
        { $set: { ...input, updatedAt: new Date() } },
        { upsert: true },
      );
      return this.layout();
    },
  };
}

function headerFields(header, folder, now) {
  const folderType = folder.folderType;
  return {
    zohoFolderId: header.zohoFolderId || folder.folderId,
    folderType,
    folderName: folder.folderName,
    direction: folderType === 'Sent' || folderType === 'Drafts' || folderType === 'Outbox' ? 'out' : 'in',
    from: header.from,
    to: header.to,
    cc: header.cc,
    subject: header.subject,
    snippet: header.snippet,
    unread: header.unread,
    hasAttachment: header.hasAttachment,
    occurredAt: header.occurredAt,
    updatedAt: now,
  };
}

function toMessage({ _id, ...message }) {
  return {
    id: _id.toHexString(),
    ...message,
    from: cleanMailAddress(message.from),
    to: cleanMailAddress(message.to),
    ...(message.cc != null && { cc: cleanMailAddress(message.cc) }),
  };
}

function toLayout({ brand, logoUrl, footer }) {
  return { brand, logoUrl, footer };
}

function toTemplate({ _id, name, fileName, contentType, size }) {
  return { id: _id.toHexString(), name, fileName, contentType, size };
}

function asBuffer(data) {
  if (Buffer.isBuffer(data)) return data;
  if (typeof data?.value === 'function') return Buffer.from(data.value());
  return Buffer.from(data.buffer ?? data);
}
