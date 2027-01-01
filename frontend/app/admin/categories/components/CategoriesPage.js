'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import AdminShell from '../../blogs/components/AdminShell';
import { useAdmin } from '../../blogs/components/AdminProvider';

export default function CategoriesPage() {
  const { user, isAdmin, request } = useAdmin();
  const userId = user?.id;
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState(null);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError('');
    try {
      const result = await request('categories');
      setCategories(result.data || []);
    } catch (err) {
      setError(err.message || 'Could not load categories.');
    } finally {
      setLoading(false);
    }
  }, [request, userId]);

  useEffect(() => { load(); }, [load]);

  const visibleCategories = useMemo(() => {
    const query = search.trim().toLowerCase();
    return categories.filter(category => !query || category.name.toLowerCase().includes(query));
  }, [categories, search]);

  function openCreate() {
    setError(''); setNotice(''); setName(''); setDialog({ mode: 'create' });
  }

  function openRename(category) {
    setError(''); setNotice(''); setName(category.name); setDialog({ mode: 'rename', category });
  }

  async function saveCategory(event) {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) { setError('Enter a category name.'); return; }
    setSaving(true); setError(''); setNotice('');
    try {
      if (dialog.mode === 'create') {
        await request('categories', { method: 'POST', body: JSON.stringify({ name: cleanName }) });
        setNotice(`“${cleanName}” was created.`);
      } else {
        await request(`categories/${dialog.category.id}`, { method: 'PATCH', body: JSON.stringify({ name: cleanName }) });
        setNotice(`Category renamed to “${cleanName}”.`);
      }
      setDialog(null);
      await load();
    } catch (err) {
      setError(err.message || 'Could not save the category.');
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory(category) {
    if (category.posts_count > 0) return;
    if (!window.confirm(`Delete the unused category “${category.name}”?`)) return;
    setError(''); setNotice('');
    try {
      await request(`categories/${category.id}`, { method: 'DELETE' });
      setNotice(`“${category.name}” was deleted.`);
      await load();
    } catch (err) {
      setError(err.message || 'Could not delete the category.');
    }
  }

  return <AdminShell title="Categories">
    <main className="admin-content">
      <div className="admin-page-intro"><div><h2>Categories</h2><p>Organize posts with categories used across your blog</p></div><button className="admin-primary" type="button" onClick={openCreate}><span className="material-symbols-outlined">add</span>Add Category</button></div>
      <section className="admin-category-summary"><span className="admin-stat-icon">label</span><div><span>Categories</span><strong>{loading ? '—' : categories.length}</strong></div><p>Renaming a category updates every post assigned to it. Only unused categories can be deleted.</p></section>
      {notice && <p className="admin-success admin-message" role="status">{notice}</p>}
      <section className="admin-table-card admin-category-manager">
        <div className="admin-filters"><label className="admin-search"><span className="material-symbols-outlined">search</span><input aria-label="Search categories" placeholder="Search categories" value={search} onChange={event => setSearch(event.target.value)} /></label><span className="admin-category-result">{loading ? 'Loading…' : `${visibleCategories.length} of ${categories.length} ${categories.length === 1 ? 'category' : 'categories'}`}</span></div>
        {error && !dialog && <p className="admin-error admin-message" role="alert">{error}</p>}
        {loading ? <p className="admin-empty">Loading categories…</p> : visibleCategories.length ? <div className="admin-category-grid">{visibleCategories.map(category => <article className="admin-category-card" key={category.id}><div className="admin-category-card-head"><span className="material-symbols-outlined">label</span><span className="admin-category-pill">{category.posts_count} {category.posts_count === 1 ? 'post' : 'posts'}</span></div><h3>{category.name}</h3><p>{category.published_posts_count} published <span>·</span> {category.draft_posts_count} drafts</p><div className="admin-category-actions"><button type="button" onClick={() => openRename(category)}>Rename</button>{isAdmin && (category.posts_count ? <button type="button" disabled title="Move the posts out of this category before deleting it">Delete</button> : <button type="button" className="danger" onClick={() => deleteCategory(category)}>Delete</button>)}{category.posts_count > 0 && <Link href={`/admin/blogs?category=${encodeURIComponent(category.name)}`}>View posts <span aria-hidden="true">→</span></Link>}</div></article>)}</div> : <div className="admin-category-empty"><span className="material-symbols-outlined">label_off</span><h3>{search ? 'No matching categories' : 'No categories yet'}</h3><p>{search ? 'Try a different search.' : 'Add a category to organize blog posts.'}</p>{!search && <button className="admin-primary" type="button" onClick={openCreate}>Add a category</button>}</div>}
      </section>
    </main>
    {dialog && <div className="admin-preview-overlay" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !saving) setDialog(null); }}><form className="admin-category-dialog" role="dialog" aria-modal="true" aria-labelledby="category-dialog-title" onSubmit={saveCategory}><div className="admin-preview-dialog-head"><h2 id="category-dialog-title">{dialog.mode === 'create' ? 'Add category' : 'Rename category'}</h2><button type="button" onClick={() => setDialog(null)} aria-label="Close" disabled={saving}>×</button></div><label htmlFor="category-name">Category name</label><input id="category-name" autoFocus maxLength={80} value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Local History" />{dialog.mode === 'rename' && <p>All {dialog.category.posts_count} assigned {dialog.category.posts_count === 1 ? 'post will' : 'posts will'} use the new name.</p>}{error && <p className="admin-error" role="alert">{error}</p>}<div className="admin-category-dialog-actions"><button type="button" onClick={() => setDialog(null)} disabled={saving}>Cancel</button><button className="admin-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : dialog.mode === 'create' ? 'Create category' : 'Save name'}</button></div></form></div>}
  </AdminShell>;
}
