'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import AdminShell from './AdminShell';
import { useAdmin } from './AdminProvider';
import { IndexBadge } from './IndexStatus';

const categories = ['Neighborhood', 'Dining & Cafes', 'Inside the Inn', 'Day Trips', 'Charleston Guides'];
const dateLabel = value => value ? new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit', year: 'numeric' }).format(new Date(value)) : '—';

export default function BlogPosts() {
  const { user, isAdmin, request } = useAdmin();
  const userId = user?.id;
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [category, setCategory] = useState('all');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true); setError('');
    try {
      const result = await request('posts?per_page=100');
      setPosts(result.data || []);
    } catch (err) { setError(err.message || 'Could not load posts.'); }
    finally { setLoading(false); }
  }, [request, userId]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const initialCategory = new URLSearchParams(window.location.search).get('category');
    if (initialCategory) setCategory(initialCategory);
  }, []);

  const visiblePosts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return posts.filter(post => (status === 'all' || post.status === status)
      && (category === 'all' || post.category === category)
      && (!query || post.title.toLowerCase().includes(query) || post.slug.toLowerCase().includes(query)));
  }, [category, posts, search, status]);

  const totals = useMemo(() => ({
    total: posts.length,
    published: posts.filter(post => post.status === 'published').length,
    drafts: posts.filter(post => post.status !== 'published').length,
  }), [posts]);

  async function toggleFeatured(post) {
    try { await request(`posts/${post.id}`, { method: 'PATCH', body: JSON.stringify({ ...post, featured: !post.featured }) }); await load(); }
    catch (err) { setError(err.message || 'Could not update featured post.'); }
  }
  async function toggleStatus(post) {
    try {
      const nextStatus = post.status === 'published' ? 'draft' : 'published';
      await request(`posts/${post.id}`, { method: 'PATCH', body: JSON.stringify({ ...post, status: nextStatus, published_at: nextStatus === 'published' ? (post.published_at || new Date().toISOString()) : null }) });
      setNotice(nextStatus === 'draft' ? 'Post moved to drafts.' : 'Post published.'); await load();
    } catch (err) { setError(err.message || 'Could not change post status.'); }
  }
  async function checkIndex(post) {
    setError(''); setNotice(`Checking “${post.title}”…`);
    try {
      const { data } = await request(`posts/${post.id}/index-check`, { method: 'POST' });
      setPosts(current => current.map(item => item.id === data.id ? data : item));
      const failed = data.index_report.checks.filter(item => !item.ok).length;
      setNotice(`“${post.title}”: ${data.index_status === 'indexed' ? 'indexed by Google' : data.index_status === 'not_indexed' ? 'not indexed by Google' : 'Google result not available'}. ${failed ? `${failed} page ${failed === 1 ? 'check' : 'checks'} failed. Open Edit to see details.` : 'All page checks passed.'}`);
    } catch (err) { setNotice(''); setError(err.message || 'Could not check this post.'); }
  }
  async function deletePost(post) {
    if (!window.confirm(`Delete “${post.title}”? This cannot be undone.`)) return;
    try { await request(`posts/${post.id}`, { method: 'DELETE' }); setNotice('Post deleted.'); await load(); }
    catch (err) { setError(err.message || 'Could not delete post.'); }
  }

  return <AdminShell>
    <main className="admin-content">
      <div className="admin-page-intro"><div><h2>Blog Posts</h2><p>Create, edit, and publish articles to your website</p></div><Link className="admin-primary" href="/admin/blogs/new"><span className="material-symbols-outlined">add</span>New Blog Post</Link></div>
      <section className="admin-stats" aria-label="Post totals">
        <article><span className="admin-stat-icon">library_books</span><div><span>Total Posts</span><strong>{totals.total}</strong></div></article>
        <article><span className="admin-stat-icon">check_circle</span><div><span>Published</span><strong>{totals.published}</strong></div></article>
        <article><span className="admin-stat-icon">edit_note</span><div><span>Drafts</span><strong>{totals.drafts}</strong></div></article>
      </section>
      <section className="admin-table-card">
        <div className="admin-filters">
          <label className="admin-search"><span className="material-symbols-outlined">search</span><input placeholder="Search by title or slug" value={search} onChange={e => setSearch(e.target.value)} /></label>
          <div className="admin-filter-tabs" role="tablist" aria-label="Post status">
            {['all', 'published', 'draft'].map(item => <button key={item} role="tab" aria-selected={status === item} className={status === item ? 'selected' : ''} onClick={() => setStatus(item)}>{item === 'all' ? 'All' : item === 'published' ? 'Published' : 'Drafts'}</button>)}
          </div>
          <label className="admin-category">Category: <select value={category} onChange={e => setCategory(e.target.value)}><option value="all">All</option>{categories.map(item => <option key={item}>{item}</option>)}</select></label>
        </div>
        {error && <p className="admin-error admin-message" role="alert">{error}</p>}
        {notice && <p className="admin-success admin-message" role="status">{notice}</p>}
        <div className="admin-table-scroll"><table className="admin-post-table"><thead><tr><th>Post</th><th>Category</th><th>Featured</th><th>Status</th><th>Google</th><th>Published Date</th><th>Actions</th></tr></thead>
          <tbody>{loading ? <tr><td colSpan="7" className="admin-empty">Loading posts…</td></tr> : visiblePosts.length === 0 ? <tr><td colSpan="7" className="admin-empty">No posts found. Create your first blog post to get started.</td></tr> : visiblePosts.map(post => <tr key={post.id}>
            <td className="admin-post-cell"><b>{post.title}</b><small>/blog/{post.slug}</small></td>
            <td><span className="admin-category-pill">{post.category}</span></td>
            <td><button className={`admin-star ${post.featured ? 'is-featured' : ''}`} onClick={() => toggleFeatured(post)} aria-label={post.featured ? `Remove ${post.title} from featured` : `Feature ${post.title}`} title="Toggle featured">★</button></td>
            <td><span className={`admin-status ${post.status === 'published' ? 'published' : 'draft'}`}>{post.status === 'published' ? 'Published' : 'Draft'}</span></td>
            <td>{post.status === 'published' ? <IndexBadge status={post.index_status} /> : '—'}</td>
            <td className="admin-date">{dateLabel(post.published_at)}</td>
            <td><div className="admin-row-actions"><Link href={`/admin/blogs/${post.id}/edit`}>Edit</Link><Link href={post.status === 'published' ? `/blog/${post.slug}` : `/admin/blogs/${post.id}/edit?preview=1`} target="_blank">{post.status === 'published' ? 'Preview' : 'Preview draft'}</Link><details className="admin-more"><summary aria-label={`More actions for ${post.title}`}>⋯</summary><div><button onClick={() => toggleStatus(post)}>{post.status === 'published' ? 'Move to draft' : 'Publish'}</button>{post.status === 'published' && <button onClick={() => checkIndex(post)}>Check Google index</button>}{isAdmin && <button className="danger" onClick={() => deletePost(post)}>Delete</button>}</div></details></div></td>
          </tr>)}</tbody></table></div>
        <div className="admin-table-foot"><span>Showing {visiblePosts.length} of {posts.length} {posts.length === 1 ? 'post' : 'posts'}</span><button onClick={load} className="admin-refresh" disabled={loading}>Refresh</button></div>
      </section>
    </main>
  </AdminShell>;
}
