const DROP_BLOCK =
  /<\s*(script|style|iframe|object|embed|form|link|meta|base|svg)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi;
const DROP_TAG = /<\s*(script|style|iframe|object|embed|form|link|meta|base|svg)[^>]*\/?\s*>/gi;
const ALLOWED = new Set([
  'p',
  'br',
  'div',
  'span',
  'strong',
  'b',
  'em',
  'i',
  'u',
  'ul',
  'ol',
  'li',
  'blockquote',
  'a',
  'h1',
  'h2',
  'h3',
  'h4',
  'table',
  'thead',
  'tbody',
  'tr',
  'td',
  'th',
]);

/** Keeps a small set of formatting tags. Scripts and event handlers never reach the browser. */
export function sanitizeMailHtml(value) {
  if (!value) return '';
  const stripped = String(value)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(DROP_BLOCK, '')
    .replace(DROP_TAG, '');
  return stripped.replace(/<\/?([a-z0-9]+)([^>]*)>/gi, (match, tag, attrs) => {
    const name = tag.toLowerCase();
    if (!ALLOWED.has(name)) return '';
    if (match.startsWith('</')) return `</${name}>`;
    if (name === 'br') return '<br>';
    if (name !== 'a') return `<${name}>`;
    const href = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrs);
    const url = (href?.[1] || href?.[2] || href?.[3] || '').trim();
    if (!/^(https?:|mailto:)/i.test(url)) return '<a>';
    return `<a href="${escapeAttr(url)}" rel="noopener noreferrer">`;
  });
}

export function htmlToText(value) {
  return decodeEntities(
    sanitizeMailHtml(value)
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h1|h2|h3|h4|tr)>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Zoho returns a display name as `&lt;info@…&gt;`. The panel shows the address itself. */
export function cleanMailAddress(value) {
  return String(value ?? '')
    .split(',')
    .map(cleanOneAddress)
    .filter(Boolean)
    .join(', ');
}

export function snippetFrom(text) {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > 180 ? `${flat.slice(0, 177)}…` : flat;
}

function cleanOneAddress(value) {
  const text = decodeEntities(value).replace(/\s+/g, ' ').trim();
  const named = /^(.*?)\s*<([^<>]+)>\s*$/.exec(text);
  if (!named) return text;
  const name = named[1].replace(/^"|"$/g, '').trim();
  const email = named[2].trim();
  return name ? `${name} · ${email}` : email;
}

function decodeEntities(value) {
  return value
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"');
}

function escapeAttr(value) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}
