import { getPublicPosts } from './blog/data';

export const dynamic = 'force-dynamic';

const SITE_URL = 'https://www.jjwinn.com';
const pages = ['', '/accommodations', '/cannonborough-suite', '/elliotborough-apartment', '/about', '/policies', '/contact', '/sister-properties', '/blog'];

export default async function sitemap() {
  const posts = await getPublicPosts();
  return [
    ...pages.map(page => ({ url: `${SITE_URL}${page || '/'}` })),
    ...posts.map(post => ({ url: `${SITE_URL}/blog/${encodeURIComponent(post.slug)}`, lastModified: post.updated_at || post.published_at }))
  ];
}
