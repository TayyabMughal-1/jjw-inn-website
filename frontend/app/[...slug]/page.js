import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { notFound } from 'next/navigation';
import HtmlPage from '../page-view';

const pages = new Set(['about', 'accommodations', 'cannonborough-suite', 'contact', 'elliotborough-apartment', 'policies', 'sister-properties']);

export default async function SitePage({ params }) {
  const { slug } = await params;
  const name = slug.join('/');
  if (!pages.has(name)) notFound();
  const html = await readFile(path.join(process.cwd(), 'content', `${name}.html`), 'utf8');
  return <HtmlPage html={html} />;
}
