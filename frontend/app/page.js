import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { withGuestReviews } from '../lib/guest-reviews';
import { pageMeta } from '../lib/page-meta';
import HtmlPage from './page-view';

const source = () => readFile(path.join(process.cwd(), 'content', 'index.html'), 'utf8');

export async function generateMetadata() {
  return pageMeta(await source());
}

export default async function Home() {
  return <HtmlPage html={await withGuestReviews(await source())} />;
}
