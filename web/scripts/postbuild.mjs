// Adds root-level routing files next to the per-locale builds (dist/web/browser/{pl,en}).
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const outDir = join(import.meta.dirname, '..', 'dist', 'web', 'browser');
const locales = ['pl', 'en'];
const defaultLocale = 'pl';

// Fallback for hosts without redirect rules.
writeFileSync(
  join(outDir, 'index.html'),
  `<!doctype html><html lang="${defaultLocale}"><head><meta charset="utf-8"><title>Apartamenty Tajlandia</title>` +
    `<meta http-equiv="refresh" content="0; url=/${defaultLocale}/"><link rel="canonical" href="/${defaultLocale}/"></head>` +
    `<body><a href="/${defaultLocale}/">Apartamenty Tajlandia</a></body></html>\n`,
);

// Cloudflare Pages / Netlify: SPA fallback per locale.
writeFileSync(
  join(outDir, '_redirects'),
  [
    `/ /${defaultLocale}/ 302`,
    ...locales.flatMap((locale) => [
      `/${locale} /${locale}/ 301`,
      `/${locale}/* /${locale}/index.html 200`,
    ]),
  ].join('\n') + '\n',
);

console.log(`postbuild: routing files written to ${outDir}`);
