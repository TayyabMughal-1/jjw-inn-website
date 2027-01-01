'use client';

import { useState } from 'react';
import AdminShell from '../blogs/components/AdminShell';
import { useAdmin } from '../blogs/components/AdminProvider';
import FormDialog, { Field } from '../components/FormDialog';
import useCollection from '../components/useCollection';

const blank = { name: '', job_title: '', bio: '', photo: '', website_url: '', instagram_url: '', linkedin_url: '', is_default: false };
const editable = author => Object.fromEntries(['id', ...Object.keys(blank)].map(key => [key, author[key] ?? blank[key]]));
const initials = name => name.split(/\s+/).map(part => part[0]).slice(0, 2).join('').toUpperCase();

function Photo({ author }) {
  return author.photo ? <img className="admin-author-photo" src={author.photo} alt="" /> : <span className="admin-author-photo" aria-hidden="true">{initials(author.name) || '?'}</span>;
}

export default function AuthorsPage() {
  const { isAdmin, uploadImage } = useAdmin();
  const authors = useCollection('authors');
  const { form } = authors;
  const [uploading, setUploading] = useState(false);

  async function choosePhoto(file) {
    if (!file) return;
    setUploading(true); authors.setError('');
    try { authors.change('photo', await uploadImage(file)); }
    catch (err) { authors.setError(err.message); }
    finally { setUploading(false); }
  }
  const text = (name, label, props) => <Field id={`author-${name}`} label={label}><input id={`author-${name}`} value={form[name]} onChange={event => authors.change(name, event.target.value)} {...props} /></Field>;

  return <AdminShell title="Authors"><main className="admin-content">
    <div className="admin-page-intro"><div><h2>Authors</h2><p>Profiles you can choose in a blog post. They appear with the article on the website</p></div><button className="admin-primary" type="button" onClick={() => authors.open(blank)}><span className="material-symbols-outlined" aria-hidden="true">add</span>Add Author</button></div>
    {authors.notice && <p className="admin-success" role="status">{authors.notice}</p>}
    {authors.error && !form && <p className="admin-error" role="alert">{authors.error}</p>}
    <section className="admin-table-card">{authors.loading ? <p className="admin-empty">Loading authors…</p> : !authors.items.length ? <p className="admin-empty">No author profiles yet. Posts show “JJW Inn” until you add one.</p> : <div className="admin-category-grid">{authors.items.map(author => <article className="admin-category-card" key={author.id}>
      <div className="admin-author-head"><Photo author={author} /><div><h3>{author.name}</h3><p>{author.job_title || 'No job title'}</p></div></div>
      <p className="admin-card-text">{author.bio || 'No bio yet.'}</p>
      <p>{author.posts_count} {author.posts_count === 1 ? 'post' : 'posts'}{author.is_default ? ' · Used for new posts' : ''}</p>
      <div className="admin-category-actions"><button type="button" onClick={() => authors.open(editable(author))}>Edit</button>{isAdmin && <button type="button" className="danger" onClick={() => authors.remove(author, `Delete the profile of ${author.name}? Their posts stay and keep the name.`, `${author.name} was deleted.`)}>Delete</button>}</div>
    </article>)}</div>}</section>
  </main>
  {form && <FormDialog title={form.id ? 'Edit author' : 'Add author'} error={authors.error} saving={authors.saving || uploading} submitLabel="Save author" onClose={authors.close} onSubmit={() => authors.save(`${form.name} was saved.`)}>
    <div className="admin-author-head"><Photo author={form} /><label className="admin-upload-btn">{uploading ? 'Uploading…' : form.photo ? 'Change photo' : 'Choose photo'}<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={event => { choosePhoto(event.target.files[0]); event.target.value = ''; }} /></label></div>
    {text('name', 'Name', { required: true, maxLength: 120, autoFocus: true })}
    {text('job_title', 'Job title', { maxLength: 120, placeholder: 'e.g. Host at the JJW Inn' })}
    <Field id="author-bio" label="Short bio"><textarea id="author-bio" rows="4" maxLength={1000} value={form.bio} onChange={event => authors.change('bio', event.target.value)} /></Field>
    {text('website_url', 'Website', { type: 'url', placeholder: 'https://' })}
    {text('instagram_url', 'Instagram', { type: 'url', placeholder: 'https://www.instagram.com/…' })}
    {text('linkedin_url', 'LinkedIn', { type: 'url', placeholder: 'https://www.linkedin.com/in/…' })}
    <label className="admin-check"><input type="checkbox" checked={form.is_default} onChange={event => authors.change('is_default', event.target.checked)} />Use this author for new posts</label>
  </FormDialog>}
  </AdminShell>;
}
