import { BlogShell } from './chrome';
import BlogListing from './listing';
import { getPublicPosts } from './data';

export const metadata = {
  title: 'Stories from Charleston & the JJW Inn | Blog',
  description: 'Neighborhood guides, Lowcountry dining recommendations, and notes on life at 149 Line Street.'
};

export default async function BlogPage() {
  const posts = await getPublicPosts();
  return <BlogShell><BlogListing posts={posts} /></BlogShell>;
}
