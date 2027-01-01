import { readFile } from 'node:fs/promises';
import path from 'node:path';
import Script from 'next/script';
import HtmlPage from '../page-view';

// Saved copy of the homepage with the first "Check availability" widget, to compare with / and /home-2.
export const metadata = {
  robots: { index: false, follow: true },
  alternates: { canonical: 'https://www.jjwinn.com/' }
};

export default async function HomeThree() {
  const html = await readFile(path.join(process.cwd(), 'content', 'home-2.html'), 'utf8');
  return <>
    <HtmlPage html={html} />
    <Script src="/js/cloudbeds-bridge.js" strategy="afterInteractive" />
    <Script src="/js/cloudbeds-quick-book.js" strategy="afterInteractive" />
  </>;
}
