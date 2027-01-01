import { readFile } from 'node:fs/promises';
import path from 'node:path';
import HtmlPage from '../page-view';

// The homepage with the previous design of the booking widget (public/booking-widget-classic.html), to compare with /.
export const metadata = {
  robots: { index: false, follow: true },
  alternates: { canonical: 'https://www.jjwinn.com/' }
};

export default async function HomeTwo() {
  const html = await readFile(path.join(process.cwd(), 'content', 'index.html'), 'utf8');
  return <HtmlPage html={html} />;
}
