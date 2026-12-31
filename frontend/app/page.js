import { readFile } from 'node:fs/promises';
import path from 'node:path';
import HtmlPage from './page-view';

export default async function Home() {
  const html = await readFile(path.join(process.cwd(), 'content', 'index.html'), 'utf8');
  return <HtmlPage html={html} />;
}
