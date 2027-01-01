'use client';

import { useState } from 'react';
import AdminShell from '../blogs/components/AdminShell';
import { useAdmin } from '../blogs/components/AdminProvider';
import FormDialog, { Field } from '../components/FormDialog';
import useCollection from '../components/useCollection';

const blank = { guest_name: '', label: '', rating: 5, body: '', status: 'published', sort_order: 0 };
const editable = review => Object.fromEntries(['id', ...Object.keys(blank)].map(key => [key, review[key] ?? blank[key]]));

export default function ReviewsPage() {
  const { isAdmin } = useAdmin();
  const reviews = useCollection('reviews');
  const { form } = reviews;
  const [status, setStatus] = useState('all');
  const visible = reviews.items.filter(review => status === 'all' || review.status === status);

  return <AdminShell title="Reviews"><main className="admin-content">
    <div className="admin-page-intro"><div><h2>Guest Reviews</h2><p>Published reviews appear in “What our guests say” on the homepage</p></div><button className="admin-primary" type="button" onClick={() => reviews.open(blank)}><span className="material-symbols-outlined" aria-hidden="true">add</span>Add Review</button></div>
    {reviews.notice && <p className="admin-success" role="status">{reviews.notice}</p>}
    {reviews.error && !form && <p className="admin-error" role="alert">{reviews.error}</p>}
    <section className="admin-table-card"><div className="admin-filters"><div className="admin-filter-tabs" role="tablist" aria-label="Review status">{[['all', 'All'], ['published', 'Published'], ['hidden', 'Hidden']].map(([value, label]) => <button key={value} type="button" role="tab" aria-selected={status === value} className={status === value ? 'selected' : ''} onClick={() => setStatus(value)}>{label}</button>)}</div><span className="admin-category-result">{visible.length} of {reviews.items.length}</span></div>
      {reviews.loading ? <p className="admin-empty">Loading reviews…</p> : !visible.length ? <p className="admin-empty">No reviews here.</p> : <div className="admin-category-grid">{visible.map(review => <article className="admin-category-card" key={review.id}>
        <div className="admin-category-card-head"><span className="admin-review-stars" role="img" aria-label={`${review.rating} out of 5 stars`}>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span><span className={`admin-status ${review.status === 'published' ? 'published' : 'draft'}`}>{review.status === 'published' ? 'Published' : 'Hidden'}</span></div>
        <h3>{review.guest_name}</h3><p>{review.label || 'Guest review'}</p><p className="admin-card-text">{review.body}</p>
        <div className="admin-category-actions"><button type="button" onClick={() => reviews.open(editable(review))}>Edit</button><button type="button" onClick={() => reviews.update({ ...editable(review), status: review.status === 'published' ? 'hidden' : 'published' }, review.status === 'published' ? 'Review hidden.' : 'Review published.')}>{review.status === 'published' ? 'Hide' : 'Publish'}</button>{isAdmin && <button type="button" className="danger" onClick={() => reviews.remove(review, `Delete the review from ${review.guest_name}?`, 'Review deleted.')}>Delete</button>}</div>
      </article>)}</div>}</section>
  </main>
  {form && <FormDialog title={form.id ? 'Edit review' : 'Add review'} error={reviews.error} saving={reviews.saving} submitLabel="Save review" onClose={reviews.close} onSubmit={() => reviews.save('Review saved.')}>
    <Field id="review-name" label="Guest name"><input id="review-name" autoFocus required maxLength={120} value={form.guest_name} onChange={event => reviews.change('guest_name', event.target.value)} /></Field>
    <Field id="review-label" label="Line under the name"><input id="review-label" maxLength={120} value={form.label} onChange={event => reviews.change('label', event.target.value)} placeholder="e.g. Cannonborough Suite" /></Field>
    <div className="admin-two-fields"><Field id="review-rating" label="Stars"><select id="review-rating" value={form.rating} onChange={event => reviews.change('rating', Number(event.target.value))}>{[5, 4, 3, 2, 1].map(value => <option key={value}>{value}</option>)}</select></Field>
      <Field id="review-status" label="Status"><select id="review-status" value={form.status} onChange={event => reviews.change('status', event.target.value)}><option value="published">Published</option><option value="hidden">Hidden</option></select></Field></div>
    <Field id="review-body" label="Review"><textarea id="review-body" rows="6" required maxLength={2000} value={form.body} onChange={event => reviews.change('body', event.target.value)} /></Field>
    <Field id="review-order" label="Order" help="Lower numbers come first."><input id="review-order" type="number" min="0" max="9999" value={form.sort_order} onChange={event => reviews.change('sort_order', Number(event.target.value))} /></Field>
  </FormDialog>}
  </AdminShell>;
}
