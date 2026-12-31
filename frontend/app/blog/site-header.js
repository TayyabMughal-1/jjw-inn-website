import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pageMarkup } from '../../lib/page-markup';
import SiteHeaderClient from './site-header-client';

// The blog reuses the header from the main pages, so a menu change there shows up here too.
export default async function SiteHeader() {
  const source = await readFile(path.join(process.cwd(), 'content', 'contact.html'), 'utf8');
  const markup = pageMarkup(source);
  const header = markup.match(/<header class="hn"[\s\S]*?<\/header>/)?.[0];
  if (!header) throw new Error('The main site header was not found in content/contact.html.');
  const phoneIcon = markup.match(/<symbol id="i-phone"[\s\S]*?<\/symbol>/)?.[0] || '';
  const html = `<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">${phoneIcon}</svg>${header}`
    .replace(/ aria-current="page"/g, '')
    .replace(/href="\/blog"/g, 'href="/blog" aria-current="page"');
  return <SiteHeaderClient html={html} />;
}
