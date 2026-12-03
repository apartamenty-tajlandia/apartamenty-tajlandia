import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

const TTL_MS = 5 * 60_000;
const MAX_CHALLENGES = 1_000;
const CODE_LENGTH = 5;
/** Letters and digits that stay readable when drawn as a small bitmap. */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** 5×7 glyphs, bit 4 on the left. */
const FONT = {
  A: [0b01110, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  B: [0b11110, 0b10001, 0b10001, 0b11110, 0b10001, 0b10001, 0b11110],
  C: [0b01110, 0b10001, 0b10000, 0b10000, 0b10000, 0b10001, 0b01110],
  D: [0b11110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b11110],
  E: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b11111],
  F: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b10000],
  G: [0b01110, 0b10001, 0b10000, 0b10111, 0b10001, 0b10001, 0b01110],
  H: [0b10001, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  J: [0b00111, 0b00010, 0b00010, 0b00010, 0b00010, 0b10010, 0b01100],
  K: [0b10001, 0b10010, 0b10100, 0b11000, 0b10100, 0b10010, 0b10001],
  L: [0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b11111],
  M: [0b10001, 0b11011, 0b10101, 0b10101, 0b10001, 0b10001, 0b10001],
  N: [0b10001, 0b11001, 0b10101, 0b10011, 0b10001, 0b10001, 0b10001],
  P: [0b11110, 0b10001, 0b10001, 0b11110, 0b10000, 0b10000, 0b10000],
  Q: [0b01110, 0b10001, 0b10001, 0b10001, 0b10101, 0b10010, 0b01101],
  R: [0b11110, 0b10001, 0b10001, 0b11110, 0b10100, 0b10010, 0b10001],
  S: [0b01111, 0b10000, 0b10000, 0b01110, 0b00001, 0b00001, 0b11110],
  T: [0b11111, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100],
  U: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  V: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01010, 0b00100],
  W: [0b10001, 0b10001, 0b10001, 0b10101, 0b10101, 0b10101, 0b01010],
  X: [0b10001, 0b10001, 0b01010, 0b00100, 0b01010, 0b10001, 0b10001],
  Y: [0b10001, 0b10001, 0b01010, 0b00100, 0b00100, 0b00100, 0b00100],
  Z: [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b10000, 0b11111],
  2: [0b01110, 0b10001, 0b00001, 0b00010, 0b00100, 0b01000, 0b11111],
  3: [0b11110, 0b00001, 0b00001, 0b01110, 0b00001, 0b00001, 0b11110],
  4: [0b00010, 0b00110, 0b01010, 0b10010, 0b11111, 0b00010, 0b00010],
  5: [0b11111, 0b10000, 0b10000, 0b11110, 0b00001, 0b00001, 0b11110],
  6: [0b01110, 0b10000, 0b10000, 0b11110, 0b10001, 0b10001, 0b01110],
  7: [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b01000, 0b01000],
  8: [0b01110, 0b10001, 0b10001, 0b01110, 0b10001, 0b10001, 0b01110],
  9: [0b01110, 0b10001, 0b10001, 0b01111, 0b00001, 0b00001, 0b01110],
};

const challenges = new Map();

/** A one-time picture code. The answer stays on the server. */
export function issueCaptcha() {
  pruneChallenges(Date.now());
  const answer = Array.from({ length: CODE_LENGTH }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
  const id = randomBytes(16).toString('hex');
  challenges.set(id, { hash: digest(answer), answer, expires: Date.now() + TTL_MS });
  return { id, svg: render(answer) };
}

/** Single use. A wrong, expired or repeated code fails. */
export function verifyCaptcha(id, given) {
  const challenge = challenges.get(id);
  challenges.delete(id);
  if (!challenge || challenge.expires < Date.now() || typeof given !== 'string') return false;
  const actual = digest(given.trim().toUpperCase());
  return actual.length === challenge.hash.length && timingSafeEqual(actual, challenge.hash);
}

/** Used by the API tests to solve a challenge. Not mounted on any route. */
export function captchaAnswerForTests(id) {
  return challenges.get(id)?.answer ?? '';
}

function digest(value) {
  return createHash('sha256').update(value).digest();
}

function pruneChallenges(now) {
  for (const [id, challenge] of challenges) {
    if (challenge.expires < now || challenges.size > MAX_CHALLENGES) challenges.delete(id);
  }
}

function render(answer) {
  const width = 156;
  const height = 52;
  const pixels = [];
  for (let index = 0; index < answer.length; index += 1) {
    const glyph = FONT[answer[index]];
    const originX = 10 + index * 28 + randomInt(-1, 2);
    const originY = 8 + randomInt(0, 4);
    glyph.forEach((row, y) => {
      for (let x = 0; x < 5; x += 1) {
        if (row & (1 << (4 - x))) {
          pixels.push(
            `<rect x="${originX + x * 4}" y="${originY + y * 4}" width="3" height="3" fill="#3f3428"/>`,
          );
        }
      }
    });
  }
  const lines = Array.from({ length: 5 }, () => {
    const y = randomInt(4, height - 4);
    return `<line x1="0" y1="${y}" x2="${width}" y2="${y + randomInt(-3, 4)}" stroke="#c4b7a2" stroke-width="1"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#f6f1e8"/>${lines.join('')}${pixels.join('')}</svg>`;
}
