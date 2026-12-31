'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useAdmin } from './AdminProvider';

export default function AdminShell({ children, title = 'Blog Posts', editor = false }) {
  const pathname = usePathname();
  const { ready, token, login, logout, authMessage, theme, toggleTheme } = useAdmin();
  const [entry, setEntry] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function signIn(event) {
    event.preventDefault();
    setBusy(true); setError('');
    try { await login(entry.trim()); }
    catch (err) { setError(err.message || 'Could not sign in.'); }
    finally { setBusy(false); }
  }

  if (!ready) return <main className="admin-loading" data-admin-theme={theme} aria-live="polite">Loading admin…</main>;
  if (!token) return <main className="admin-login-wrap" data-admin-theme={theme}>
    <form className="admin-login" onSubmit={signIn}>
      <button type="button" className="admin-login-theme" onClick={toggleTheme}><span className="material-symbols-outlined" aria-hidden="true">{theme === 'dark' ? 'light_mode' : 'dark_mode'}</span>{theme === 'dark' ? 'Light mode' : 'Night mode'}</button>
      <div className="admin-mark">JJW</div>
      <span className="admin-pill">Admin Panel</span>
      <h1>Sign in to the blog studio</h1>
      <p>Enter the blog admin access token configured in the Laravel API.</p>
      <label htmlFor="admin-token">Admin access token</label>
      <input id="admin-token" type="password" autoComplete="current-password" value={entry} onChange={e => setEntry(e.target.value)} required />
      {(error || authMessage) && <p className="admin-error" role="alert">{error || authMessage}</p>}
      <button className="admin-primary admin-login-btn" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      <Link href="/" className="admin-back-site">Back to the website</Link>
    </form>
  </main>;

  return <div className={editor ? 'admin-frame admin-editor-frame' : 'admin-frame admin-list-frame'} data-admin-theme={theme}>
    {!editor && <aside className="admin-sidebar">
      <div className="admin-brand">
        <span className="admin-mark">JJW</span><b>JJW Inn</b>
        <span className="admin-pill">Admin Panel</span>
      </div>
      <nav aria-label="Admin navigation" className="admin-nav">
        <Link href="/admin" className={pathname === '/admin' ? 'active' : ''}><span className="material-symbols-outlined">dashboard</span>Overview</Link>
        <Link href="/admin/blogs" className={pathname.startsWith('/admin/blogs') ? 'active' : ''}><span className="material-symbols-outlined">article</span>Blog Posts</Link>
        <Link href="/admin/categories" className={pathname.startsWith('/admin/categories') ? 'active' : ''}><span className="material-symbols-outlined">label</span>Categories</Link>
        <span className="admin-nav-disabled" title="Not wired yet"><span className="material-symbols-outlined">photo_library</span>Media Library <em>Soon</em></span>
        <span className="admin-nav-disabled" title="Not wired yet"><span className="material-symbols-outlined">settings</span>Settings <em>Soon</em></span>
      </nav>
      <div className="admin-sidebar-foot"><Link href="/">View Live Website <span className="material-symbols-outlined">north_east</span></Link></div>
    </aside>}
    <div className="admin-main">
      {!editor && <header className="admin-topbar"><div><span className="admin-top-eyebrow">JJW Inn · Admin Studio</span><h1>{title}</h1></div><div className="admin-topbar-actions"><button type="button" className="admin-theme-toggle" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to night mode'}><span className="material-symbols-outlined" aria-hidden="true">{theme === 'dark' ? 'light_mode' : 'dark_mode'}</span><span>{theme === 'dark' ? 'Light mode' : 'Night mode'}</span></button><button type="button" className="admin-signout" onClick={() => logout()}><span className="material-symbols-outlined" aria-hidden="true">logout</span>Sign out</button></div></header>}
      {children}
    </div>
  </div>;
}

