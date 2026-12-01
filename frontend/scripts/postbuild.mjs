// Adds root-level routing files next to the per-locale builds (dist/web/browser/{pl,en,ru,de,zh}).
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const outDir = join(import.meta.dirname, '..', 'dist', 'web', 'browser');
const locales = ['pl', 'en', 'ru', 'de', 'zh'];
// Buyers are foreigners, so visitors whose browser language we do not serve get English.
const defaultLocale = 'en';

// `/` picks the visitor's browser language; without JavaScript the meta refresh goes to English.
const detect =
  `var s=${JSON.stringify(locales)},l=(navigator.languages||[navigator.language||'']),t='${defaultLocale}';` +
  `for(var i=0;i<l.length;i++){var c=String(l[i]).slice(0,2).toLowerCase();if(s.indexOf(c)>-1){t=c;break}}` +
  `location.replace('/'+t+'/'+location.search+location.hash);`;
writeFileSync(
  join(outDir, 'index.html'),
  `<!doctype html><html lang="${defaultLocale}"><head><meta charset="utf-8"><title>Apartamenty Tajlandia</title>` +
    `<script>${detect}</script>` +
    `<noscript><meta http-equiv="refresh" content="0; url=/${defaultLocale}/"></noscript>` +
    locales.map((locale) => `<link rel="alternate" hreflang="${locale}" href="/${locale}/">`).join('') +
    `<link rel="alternate" hreflang="x-default" href="/${defaultLocale}/"></head>` +
    `<body>${locales.map((locale) => `<a href="/${locale}/">${locale.toUpperCase()}</a>`).join(' ')}</body></html>\n`,
);

// Cloudflare Pages / Netlify: SPA fallback per locale; `/` is served by index.html above.
// Every locale build gets its own copy of `public/`; `/media` always serves the Polish one.
writeFileSync(
  join(outDir, '_redirects'),
  [
    '/media/* /pl/media/:splat 200',
    ...locales.flatMap((locale) => [`/${locale} /${locale}/ 301`, `/${locale}/* /${locale}/index.html 200`]),
  ].join('\n') + '\n',
);

console.log(`postbuild: routing files written to ${outDir}`);
