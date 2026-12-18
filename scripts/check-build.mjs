import { access, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const dist = resolve('dist');
const html = await readFile(resolve(dist, 'index.html'), 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
const errors = [];
if (new Set(ids).size !== ids.length) errors.push('Duplicate HTML IDs');
if ((html.match(/<h1\b/g) || []).length !== 1) errors.push('Expected one page heading');
for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
  const url = match[1];
  if (url.startsWith('#')) {
    if (!ids.includes(url.slice(1))) errors.push('Missing anchor ' + url);
  } else if (url.startsWith('/') && !url.startsWith('//')) {
    const path = url.split(/[?#]/)[0];
    try { await access(resolve(dist, '.' + path)); }
    catch { errors.push('Missing asset ' + path); }
  }
}
for (const file of ['404.html', 'robots.txt', 'sitemap.xml', 'favicon.svg', 'apple-touch-icon.png', 'social-card.png']) {
  try { await access(resolve(dist, file)); }
  catch { errors.push('Missing launch file ' + file); }
}
for (const marker of ['rel="canonical"', 'og:image', 'twitter:card', 'application/ld+json', 'name="description"']) {
  if (!html.includes(marker)) errors.push('Missing metadata ' + marker);
}
if (errors.length) throw new Error(errors.join('\n'));
process.stdout.write('Storefront build checks passed.\n');
