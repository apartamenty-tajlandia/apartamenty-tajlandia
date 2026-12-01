/** Same rule as the backend `slug` validator. */
export const SLUG_PATTERN = /^[a-z0-9-]{1,80}$/;

/** URL-safe address from a title: `Plaże Phuket` → `plaze-phuket`. */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
