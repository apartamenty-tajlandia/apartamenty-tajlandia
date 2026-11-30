import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const TOKEN_TTL_MS = 8 * 60 * 60_000;

export function createAdminAuth({ password, tokenSecret }, { now = () => Date.now() } = {}) {
  const enabled = Boolean(password && tokenSecret);

  const sign = (payload) => createHmac('sha256', tokenSecret).update(payload).digest('base64url');

  const verify = (token) => {
    if (!enabled || typeof token !== 'string') return false;
    const [payload, signature] = token.split('.');
    if (!payload || !signature || !safeEqual(signature, sign(payload))) return false;
    try {
      const { exp } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      return typeof exp === 'number' && exp > now();
    } catch {
      return false;
    }
  };

  return {
    enabled,
    verify,

    /** Returns a signed token, or `null` when the password is wrong or admin access is off. */
    login(candidate) {
      if (!enabled || typeof candidate !== 'string' || !safeEqual(candidate, password)) {
        return null;
      }
      const expiresAt = now() + TOKEN_TTL_MS;
      const payload = Buffer.from(JSON.stringify({ exp: expiresAt })).toString('base64url');
      return { token: `${payload}.${sign(payload)}`, expiresAt: new Date(expiresAt).toISOString() };
    },

    middleware() {
      return (req, res, next) => {
        const header = req.get('authorization') ?? '';
        const token = header.startsWith('Bearer ') ? header.slice(7) : '';
        if (!verify(token)) {
          res.status(401).json({ ok: false, error: 'unauthorized' });
          return;
        }
        next();
      };
    },
  };
}

/** Hashing first gives equal-length buffers, so the comparison time does not leak the length. */
function safeEqual(a, b) {
  const digest = (value) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}
