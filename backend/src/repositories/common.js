export const QUERY_TIMEOUT_MS = 5_000;

export class ConflictError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

/** Public payloads never expose publishing flags, lock versions or audit timestamps. */
export function toPublic({ _id, published: _p, version: _v, createdAt: _c, updatedAt: _u, ...rest }) {
  return { id: _id.toHexString(), ...rest };
}

export function toAdmin({ _id, ...rest }) {
  return { id: _id.toHexString(), ...rest };
}

export function mapDuplicateSlug(err) {
  return err?.code === 11000 ? new ConflictError('slug_taken') : err;
}

/** Admin search: a prefix match on `slug` stays on the unique slug index. */
export function slugPrefixQuery(q) {
  const prefix = q
    ?.toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-');
  return prefix ? { slug: { $regex: `^${escapeRegex(prefix)}` } } : {};
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
