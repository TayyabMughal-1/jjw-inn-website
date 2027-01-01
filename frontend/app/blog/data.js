import { safeArticleHtml } from './sanitizeArticleHtml';

const author = { name: 'The JJW Inn', image: '' };

const apiBase = () => (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');

function normalizePost(post) {
  const profile = post.author_profile;
  const person = typeof post.author === 'string' ? { name: post.author } : (post.author || author);
  const categoryCovers = {
    'Neighborhood': '/blog-assets/blog_king_street.jpg',
    'Dining & Cafes': '/blog-assets/blog_dining.jpg',
    'Inside the Inn': '/blog-assets/blog_suite_interior.jpg',
    'Day Trips': '/blog-assets/blog_waterfront.jpg',
    'Charleston Guides': '/blog-assets/blog_architecture.jpg'
  };
  let cover = post.cover_image || post.coverImage || categoryCovers[post.category] || '/blog-assets/featured_charleston_porch.jpg';
  if (cover.startsWith('/storage/') && apiBase()) cover = `${apiBase()}${cover}`;
  return {
    ...post,
    slug: post.slug || String(post.id || ''),
    excerpt: post.excerpt || '',
    category: post.category?.name || post.category || 'Inside the Inn',
    cover_image: cover,
    cover_alt: post.cover_image_alt || post.cover_alt || '',
    // A chosen profile shows its own photo, or initials. It never borrows another person's photo.
    author: profile
      ? { ...profile, image: profile.photo || '' }
      : { name: person.name || author.name, image: person.image || person.avatar || author.image },
    published_at: post.published_at || post.created_at || new Date().toISOString(),
    read_minutes: post.read_minutes || post.reading_time || post.reading_time_minutes || 5,
    content: post.content || post.body || ''
  };
}

function responsePosts(json) {
  const rows = Array.isArray(json) ? json : (json?.data ?? json?.posts ?? json?.items ?? []);
  return Array.isArray(rows) ? rows.map(normalizePost).filter(post => post.status !== 'draft') : [];
}

export async function getPublicPosts() {
  const base = apiBase();
  if (!base) return [];
  try {
    const response = await fetch(`${base}/api/v1/posts?page=1&per_page=100`, { cache: 'no-store' });
    if (!response.ok) return [];
    return responsePosts(await response.json());
  } catch {
    return [];
  }
}

export async function getPublicPost(slug) {
  const base = apiBase();
  if (!base) return null;
  const response = await fetch(`${base}/api/v1/posts/${encodeURIComponent(slug)}`, { cache: 'no-store' });
  if (response.status === 404) return null;
  // Any other failure is a server error, not a missing post, so search engines do not drop the page.
  if (!response.ok) throw new Error(`The blog API answered with ${response.status}.`);
  return normalizePost((await response.json()).data);
}

export function getRelatedPosts(posts, currentSlug, limit = 3) {
  return posts.filter(post => post.slug !== currentSlug).slice(0, limit);
}

export function formatDate(value) {
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit', year: 'numeric' }).format(date);
}

export function articleHeadings(content) {
  if (!content) return [];
  return [...content.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map((match, index) => {
    const title = match[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
    return { title, id: `section-${index + 1}` };
  });
}

export { safeArticleHtml };

export const fallbackAuthor = author;
