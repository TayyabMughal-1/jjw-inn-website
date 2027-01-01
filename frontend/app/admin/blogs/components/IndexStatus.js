'use client';

import { useState } from 'react';
import { useAdmin } from './AdminProvider';

const LABELS = { indexed: 'Indexed', not_indexed: 'Not indexed', unknown: 'Google not checked' };

export function IndexBadge({ status }) {
  return <span className={`admin-status index-${status || 'none'}`}>{LABELS[status] || 'Not checked'}</span>;
}

// Shows the last result for one post, and checks it again on request.
export default function IndexStatus({ post, onChecked }) {
  const { request } = useAdmin();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const report = post.index_report;
  const url = report?.url;

  async function check() {
    setBusy(true); setError('');
    try { onChecked((await request(`posts/${post.id}/index-check`, { method: 'POST' })).data); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  if (post.status !== 'published') return <p className="admin-index-note">Publish this post to check whether Google has indexed it.</p>;
  return <div className="admin-index">
    <div className="admin-index-head"><IndexBadge status={post.index_status} />{post.index_checked_at && <small>Checked {new Date(post.index_checked_at).toLocaleString()}</small>}</div>
    {report?.google && <p className="admin-index-note">Google says: {report.google.coverage || 'no details'}.{report.google.last_crawl_at ? ` Last visit: ${new Date(report.google.last_crawl_at).toLocaleDateString()}.` : ''}</p>}
    {report?.google_error && <p className="admin-error" role="alert">{report.google_error}</p>}
    {report && !report.google_connected && <p className="admin-index-note">Google Search Console is not connected yet, so only the page itself was checked. An admin can see how to connect it in Settings.</p>}
    {report?.checks && <ul className="admin-index-checks">{report.checks.map(item => <li key={item.label} className={item.ok ? 'ok' : 'bad'}><span className="material-symbols-outlined" aria-hidden="true">{item.ok ? 'check_circle' : 'error'}</span><div><b>{item.label}</b><small>{item.detail}</small></div></li>)}</ul>}
    {error && <p className="admin-error" role="alert">{error}</p>}
    <div className="admin-index-actions"><button type="button" onClick={check} disabled={busy}>{busy ? 'Checking…' : 'Check now'}</button>
      {url && <a href={report.google?.link || `https://www.google.com/search?q=${encodeURIComponent(`site:${url}`)}`} target="_blank" rel="noopener noreferrer">{report.google?.link ? 'Open in Search Console' : 'Search on Google'}</a>}</div>
  </div>;
}
