import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { notFound } from 'next/navigation';
import { pageMeta } from '../../lib/page-meta';
import HtmlPage from '../page-view';

const pages = new Set(['about', 'accommodations', 'cannonborough-suite', 'contact', 'elliotborough-apartment', 'policies', 'sister-properties']);

async function pageSource(params) {
  const { slug } = await params;
  const name = slug.join('/');
  if (!pages.has(name)) notFound();
  return readFile(path.join(process.cwd(), 'content', `${name}.html`), 'utf8');
}

export async function generateMetadata({ params }) {
  return pageMeta(await pageSource(params));
}

export default async function SitePage({ params }) {
  return <HtmlPage html={await pageSource(params)} />;
}
