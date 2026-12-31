import { readFile } from 'node:fs/promises';
import path from 'node:path';
import HtmlPage from './page-view';

export default async function NotFound() {
  const html = await readFile(path.join(process.cwd(), 'content', '404.html'), 'utf8');
  return <HtmlPage html={html} />;
}
