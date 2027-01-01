'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import AdminShell from './AdminShell';
import { useAdmin } from './AdminProvider';
import IndexStatus from './IndexStatus';
import RichHtmlEditor from './RichHtmlEditor';
import { normalizePastedHtml, safeArticleHtml } from '../../../blog/sanitizeArticleHtml';

const emptyPost = { title: '', slug: '', excerpt: '', body: '', category: 'Neighborhood', cover_image: '', cover_image_alt: '', author: 'JJW Inn', author_id: null, status: 'draft', featured: false, tags: [], published_at: '', meta_title: '', meta_description: '', canonical_url: '' };
const defaultCategories = ['Neighborhood', 'Dining & Cafes', 'Inside the Inn', 'Day Trips', 'Charleston Guides', 'Other'];
const slugify = value => value.toLowerCase().trim().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const localDate = value => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
// Empty fields come back as null, but the form inputs need text.
const withoutNulls = post => Object.fromEntries(Object.entries(post).filter(([, value]) => value !== null));
const safePreviewHtml = html => safeArticleHtml(html, '.admin-preview-body');

export default function BlogEditor({ postId = null, previewOnLoad = false }) {
  const { user, request, uploadImage, theme, toggleTheme } = useAdmin();
  const userId = user?.id;
  const router = useRouter();
  const loadedRef = useRef(false);
  const editing = Boolean(postId);
  const [form, setForm] = useState(emptyPost);
  const [slugManual, setSlugManual] = useState(false);
  const [loading, setLoading] = useState(editing);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(false);
  const [categories, setCategories] = useState(defaultCategories);
  const [authors, setAuthors] = useState([]);
  const [coverDrag, setCoverDrag] = useState(false);

  useEffect(() => {
    if (!userId) return;
    request('categories').then(result => {
      const names = (result.data || []).map(category => typeof category === 'string' ? category : category.name).filter(Boolean);
      if (names.length) setCategories(current => [...new Set([...names, ...current])]);
    }).catch(() => {});
    request('authors').then(result => {
      setAuthors(result.data);
      const preferred = result.data.find(author => author.is_default);
      if (!editing && preferred) setForm(current => current.author_id || current.author !== emptyPost.author ? current : { ...current, author_id: preferred.id, author: preferred.name });
    }).catch(() => {});
  }, [editing, request, userId]);

  const loadPost = useCallback(async () => {
    // Load once. Signing in again after a session ends must not replace unsaved changes.
    if (!postId || !userId || loadedRef.current) return;
    setLoading(true); setError('');
    try {
      const result = await request(`posts/${postId}`);
      const post = result.data;
      setForm({ ...emptyPost, ...withoutNulls(post), tags: post.tags || [], body: normalizePastedHtml(post.body || post.content || ''), published_at: localDate(post.published_at) });
      setSlugManual(true);
      loadedRef.current = true;
      if (previewOnLoad) setPreview(true);
    } catch (err) { setError(err.message || 'Could not load this post.'); }
    finally { setLoading(false); }
  }, [postId, previewOnLoad, request, userId]);

  useEffect(() => { loadPost(); }, [loadPost]);
  function update(field, value) {
    setForm(current => ({ ...current, [field]: value, ...(field === 'title' && !slugManual ? { slug: slugify(value) } : {}) }));
  }

  async function save(status = form.status) {
    if (!form.title.trim()) { setError('Add a title before saving.'); return; }
    if (!form.excerpt.trim()) { setError('Add a short excerpt before saving.'); return; }
    if (!form.body.trim()) { setError('Add the blog post content before saving.'); return; }
    setBusy(true); setError(''); setMessage('');
    const payload = {
      ...form,
      body: form.body,
      slug: form.slug || slugify(form.title),
      status,
      tags: Array.isArray(form.tags) ? form.tags : String(form.tags || '').split(',').map(item => item.trim()).filter(Boolean),
      published_at: status === 'published' ? (form.published_at ? new Date(form.published_at).toISOString() : new Date().toISOString()) : null,
      meta_title: form.meta_title || form.title,
      meta_description: form.meta_description || form.excerpt,
    };
    try {
      const result = await request(editing ? `posts/${postId}` : 'posts', { method: editing ? 'PATCH' : 'POST', body: JSON.stringify(payload) });
      const saved = result.data;
      setForm({ ...emptyPost, ...withoutNulls(saved), tags: saved.tags || [], body: saved.body || saved.content || '', published_at: localDate(saved.published_at) });
      setSlugManual(true);
      setMessage(status === 'published' ? 'Post published successfully.' : 'Draft saved.');
      if (!editing && saved.id) router.replace(`/admin/blogs/${saved.id}/edit`);
    } catch (err) { setError(err.message || 'Could not save this post.'); }
    finally { setBusy(false); }
  }

  async function uploadCover(file) {
    if (!file) return;
    setUploading(true); setError(''); setMessage('');
    try {
      update('cover_image', await uploadImage(file));
      setMessage('Cover image uploaded. Save the post to keep it.');
    } catch (err) { setError(err.message || 'Could not upload that image.'); }
    finally { setUploading(false); }
  }

  function chooseAuthor(value) {
    const author = authors.find(item => String(item.id) === value);
    setForm(current => ({ ...current, author_id: author?.id ?? null, author: author?.name ?? emptyPost.author }));
  }

  if (loading) return <AdminShell editor><main className="admin-loading">Loading post…</main></AdminShell>;

  return <AdminShell editor>
    <header className="admin-editor-topbar">
      <div className="admin-editor-top-left"><Link href="/admin/blogs" className="admin-editor-back"><span className="material-symbols-outlined">arrow_back</span>Back to Posts</Link><span className="admin-editor-saved"><i className="admin-saved-dot" />{busy ? 'Saving…' : message || (form.status === 'published' ? 'Published post' : 'Saved as draft')}</span><span className={`admin-status ${form.status === 'published' ? 'published' : 'draft'}`}>{form.status === 'published' ? 'Published' : 'Draft'}</span></div>
      <div className="admin-editor-actions"><button type="button" className="admin-theme-toggle" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to night mode'}><span className="material-symbols-outlined" aria-hidden="true">{theme === 'dark' ? 'light_mode' : 'dark_mode'}</span><span>{theme === 'dark' ? 'Light mode' : 'Night mode'}</span></button><button type="button" onClick={() => setPreview(true)}>Preview Post</button><button type="button" onClick={() => save('draft')} disabled={busy || uploading}>Save Draft</button><button type="button" className="admin-publish" onClick={() => save('published')} disabled={busy || uploading}>{busy ? 'Saving…' : 'Publish Now'}</button></div>
    </header>
    {error && <p className="admin-error admin-editor-error" role="alert">{error}</p>}
    {message && !error && <p className="admin-success admin-editor-success" role="status">{message}</p>}
    <main className="admin-editor-workspace">
      <section className="admin-editor-main" aria-label="Post content">
        <div className="admin-panel">
          <div className="admin-field"><label htmlFor="post-title">Post Title</label><input id="post-title" className="admin-title-input" value={form.title} onChange={e => update('title', e.target.value)} placeholder="Write a clear, inviting title" maxLength={180} /></div>
          <div className="admin-field"><label htmlFor="post-slug">URL Slug</label><div className="admin-editor-url"><span>jjwinn.com/blog/</span><input id="post-slug" value={form.slug} onChange={e => { setSlugManual(true); update('slug', slugify(e.target.value)); }} placeholder="your-post-url" /></div></div>
          <div className="admin-field"><label htmlFor="post-excerpt">Excerpt</label><textarea id="post-excerpt" rows="3" value={form.excerpt} onChange={e => update('excerpt', e.target.value)} placeholder="A short introduction shown on the blog listing" maxLength={500} /><div className="admin-field-counter"><span>Keep this concise for the listing card.</span><span>{form.excerpt.length}/500</span></div></div>
        </div>
        <div className="admin-panel">
          <h2>Post Content</h2>
          <RichHtmlEditor content={form.body} onChange={html => update('body', html)} uploadImage={uploadImage} onUploading={setUploading} onError={setError} />
          <p className="admin-field-help">Drag images from your computer into the text, exactly where you want them. Drag an image that is already in the text to move it. Click under an image to write a caption. JPG, PNG or WebP, up to 8 MB each.</p>
        </div>
      </section>
      <aside className="admin-editor-side" aria-label="Post settings">
        <section className="admin-panel"><h2>Cover Image</h2><div className={`admin-cover-drop ${coverDrag ? 'is-dragging' : ''}`} onDragOver={e => { e.preventDefault(); setCoverDrag(true); }} onDragLeave={() => setCoverDrag(false)} onDrop={e => { e.preventDefault(); setCoverDrag(false); uploadCover(e.dataTransfer.files[0]); }}>{form.cover_image ? <img src={form.cover_image} alt={form.cover_image_alt || 'Blog cover preview'} /> : <div className="admin-cover-empty"><span className="material-symbols-outlined">add_photo_alternate</span><b>Drop a 16:9 cover image here</b><small>Recommended 1600 × 900px JPG or WebP</small></div>}</div><label className="admin-upload-btn">{uploading ? 'Uploading…' : form.cover_image ? 'Change Image' : 'Choose Image'}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => { uploadCover(e.target.files[0]); e.target.value = ''; }} hidden disabled={uploading} /></label><div className="admin-field admin-cover-alt"><label htmlFor="cover-alt">Cover Image Alt Text</label><input id="cover-alt" value={form.cover_image_alt} onChange={e => update('cover_image_alt', e.target.value)} placeholder="Describe the image" /></div></section>
        <section className="admin-panel"><h2>Publishing</h2><div className="admin-field"><label htmlFor="post-status">Status</label><select id="post-status" value={form.status} onChange={e => update('status', e.target.value)}><option value="draft">Draft</option><option value="published">Published</option></select></div><div className="admin-field"><label htmlFor="publish-date">Publish Date</label><input id="publish-date" type="datetime-local" value={form.published_at} onChange={e => update('published_at', e.target.value)} /></div><label className="admin-check"><input type="checkbox" checked={form.featured} onChange={e => update('featured', e.target.checked)} />Feature on /blog hero</label></section>
        <section className="admin-panel"><h2>Organization</h2><div className="admin-field"><label htmlFor="post-category">Category</label><select id="post-category" value={form.category} onChange={e => update('category', e.target.value)}>{[...new Set([...categories, form.category].filter(Boolean))].map(category => <option key={category}>{category}</option>)}</select><Link href="/admin/categories" className="admin-field-help">Manage categories</Link></div><div className="admin-field"><label htmlFor="post-tags">Tags</label><input id="post-tags" value={Array.isArray(form.tags) ? form.tags.join(', ') : form.tags} onChange={e => update('tags', e.target.value)} placeholder="Charleston, food, local guide" /><span className="admin-field-help">Separate tags with commas.</span></div><div className="admin-field"><label htmlFor="post-author">Author</label><select id="post-author" value={form.author_id ?? ''} onChange={e => chooseAuthor(e.target.value)}><option value="">{form.author_id ? emptyPost.author : form.author || emptyPost.author} (no profile)</option>{authors.map(author => <option key={author.id} value={author.id}>{author.name}{author.job_title ? `, ${author.job_title}` : ''}</option>)}</select><Link href="/admin/authors" className="admin-field-help">Manage author profiles</Link></div></section>
        {editing && <section className="admin-panel"><h2>Google Index</h2><IndexStatus post={form} onChecked={saved => setForm(current => ({ ...current, index_status: saved.index_status, index_report: saved.index_report, index_checked_at: saved.index_checked_at }))} /></section>}
        <section className="admin-panel"><h2>SEO &amp; Metadata</h2><div className="admin-field"><label htmlFor="meta-title">Meta Title</label><input id="meta-title" value={form.meta_title} onChange={e => update('meta_title', e.target.value)} maxLength={60} /><div className="admin-field-counter"><span />{form.meta_title.length}/60</div></div><div className="admin-field"><label htmlFor="meta-description">Meta Description</label><textarea id="meta-description" rows="3" value={form.meta_description} onChange={e => update('meta_description', e.target.value)} maxLength={160} /><div className="admin-field-counter"><span />{form.meta_description.length}/160</div></div><div className="admin-field"><label htmlFor="canonical-url">Canonical URL</label><input id="canonical-url" type="url" value={form.canonical_url} onChange={e => update('canonical_url', e.target.value)} placeholder="https://jjwinn.com/blog/..." /></div><div className="admin-field"><span className="admin-field-label">Search Preview</span><div className="admin-preview-box"><small>https://jjwinn.com/blog/{form.slug || 'your-post-url'}</small><b>{form.meta_title || form.title || 'Your blog post title'}</b><p>{form.meta_description || form.excerpt || 'Add a description to preview how this post may appear in search.'}</p></div></div></section>
      </aside>
    </main>
    <footer className="admin-editor-footer">Your changes are saved to the JJW Inn blog API.</footer>
    {preview && <div className="admin-preview-overlay" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setPreview(false); }}><section className="admin-preview-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-preview-title"><div className="admin-preview-dialog-head"><h2 id="admin-preview-title">Post Preview</h2><button type="button" onClick={() => setPreview(false)} aria-label="Close preview">×</button></div><span className="admin-preview-category">{form.category}</span><h1>{form.title || 'Your post title'}</h1><p className="admin-preview-excerpt">{form.excerpt || 'Your post excerpt will appear here.'}</p><p className="admin-preview-byline">By {form.author || 'JJW Inn'}{form.published_at ? ` · ${new Date(form.published_at).toLocaleDateString()}` : ''}</p>{form.cover_image && <img src={form.cover_image} alt={form.cover_image_alt || ''} />}<div className="admin-preview-body"><div className="blog-content" dangerouslySetInnerHTML={{ __html: safePreviewHtml(form.body) }} /></div></section></div>}
  </AdminShell>;
}
