import { headers } from 'next/headers';

const SITE_URL = 'https://www.jjwinn.com';

// Temporary Hostinger addresses stay out of Google. Every other domain is open to search engines.
export default async function robots() {
  const requestHeaders = await headers();
  const host = (requestHeaders.get('x-forwarded-host') || requestHeaders.get('host') || '').split(',')[0].trim().split(':')[0].toLowerCase();
  if (host.endsWith('.hostingersite.com')) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/admin' },
    sitemap: `${SITE_URL}/sitemap.xml`
  };
}
