import BlogEditor from '../../components/BlogEditor';

export const metadata = { title: 'Edit Blog Post | JJW Inn Admin' };

export default async function EditBlogPostPage({ params, searchParams }) {
  const { id } = await params;
  const query = await searchParams;
  return <BlogEditor postId={id} previewOnLoad={query.preview === '1'} />;
}
