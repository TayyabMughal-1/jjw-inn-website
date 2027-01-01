'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import AdminShell from '../blogs/components/AdminShell';
import { useAdmin } from '../blogs/components/AdminProvider';

export default function AdminOverview() {
  const { user, request } = useAdmin();
  const userId = user?.id;
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError('');
    try {
      const result = await request('posts?per_page=100');
      setPosts(result.data || []);
    } catch (err) {
      setError(err.message || 'Could not load the dashboard.');
    } finally {
      setLoading(false);
    }
  }, [request, userId]);

  useEffect(() => { load(); }, [load]);

  const published = posts.filter(post => post.status === 'published');
  const drafts = posts.filter(post => post.status !== 'published');
  const featured = posts.filter(post => post.featured);

  return <AdminShell title="Overview">
    <main className="admin-content">
      <div className="admin-page-intro"><div><h2>Overview</h2><p>A quick view of your blog content and publishing activity</p></div><Link className="admin-primary" href="/admin/blogs/new"><span className="material-symbols-outlined">add</span>New Blog Post</Link></div>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <section className="admin-stats admin-overview-stats" aria-label="Blog totals">
        <article><span className="admin-stat-icon">library_books</span><div><span>Total Posts</span><strong>{loading ? '—' : posts.length}</strong></div></article>
        <article><span className="admin-stat-icon">check_circle</span><div><span>Published</span><strong>{loading ? '—' : published.length}</strong></div></article>
        <article><span className="admin-stat-icon">edit_note</span><div><span>Drafts</span><strong>{loading ? '—' : drafts.length}</strong></div></article>
      </section>
      <div className="admin-overview-grid">
        <section className="admin-overview-panel"><div className="admin-panel-heading"><div><h2>Recently updated</h2><p>Your latest blog activity</p></div><Link href="/admin/blogs">All posts <span aria-hidden="true">→</span></Link></div>
          {loading ? <p className="admin-overview-empty">Loading posts…</p> : posts.length ? <ul className="admin-recent-list">{posts.slice(0, 6).map(post => <li key={post.id}><div><b>{post.title}</b><small>{post.category || 'Uncategorized'}</small></div><span className={`admin-status ${post.status === 'published' ? 'published' : 'draft'}`}>{post.status === 'published' ? 'Published' : 'Draft'}</span><Link href={`/admin/blogs/${post.id}/edit`} aria-label={`Edit ${post.title}`}>Edit</Link></li>)}</ul> : <p className="admin-overview-empty">No posts yet. Create your first article to get started.</p>}
        </section>
        <section className="admin-overview-panel admin-quick-panel"><div className="admin-panel-heading"><div><h2>Quick links</h2><p>Jump to common tasks</p></div></div><Link href="/admin/blogs/new"><span className="material-symbols-outlined">edit_square</span><span><b>Write a blog post</b><small>Create a draft or publish an article</small></span><span aria-hidden="true">→</span></Link><Link href="/admin/categories"><span className="material-symbols-outlined">label</span><span><b>Browse categories</b><small>See how your posts are organized</small></span><span aria-hidden="true">→</span><i>{loading ? '—' : `${new Set(posts.map(post => post.category).filter(Boolean)).size} categories`}</i></Link><div className="admin-featured-count"><span className="material-symbols-outlined">star</span><span><b>{loading ? '—' : featured.length} featured posts</b><small>Featured articles appear on your website</small></span></div></section>
      </div>
    </main>
  </AdminShell>;
}
